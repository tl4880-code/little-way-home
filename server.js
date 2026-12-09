import express from 'express';
import { createServer } from 'node:http';
import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedAnimals } from './seed.js';
import { registerInternationalRoutes } from './international.js';
import { attachRealtime } from './realtime.js';
import { createAccessPolicy } from './access.js';
import { updateStore, readStore } from './store-update.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const statuses = new Set(['updates-pending', 'in-care', 'seeking-home', 'adopted']);
const text = (v, max = 100) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const failure = (status, message) => Object.assign(new Error(message), {status});
const imagePath = v => typeof v === 'string' && /^\/(?:assets|uploads)\/[a-zA-Z0-9_.-]+\.(?:png|jpg|jpeg|webp|svg)$/.test(v) ? v : '';

export async function createApp({
  dataDir = process.env.DATA_DIR || path.join(root, 'data'),
  uploadDir = process.env.UPLOAD_DIR || (process.env.DATA_DIR ? path.join(dataDir, 'uploads') : path.join(root, 'public', 'uploads')),
  production = process.env.NODE_ENV === 'production' || Boolean(process.env.RAILWAY_ENVIRONMENT_NAME || process.env.RENDER_EXTERNAL_URL),
  publicUrl = process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : ''),
  adminPassword = process.env.ADMIN_PASSWORD || '',
  database,
  imageStore,
} = {}) {
  await mkdir(dataDir, {recursive: true});
  await mkdir(uploadDir, {recursive: true});
  const db = database || new Low(new JSONFile(path.join(dataDir, 'rescues.json')), {animals: structuredClone(seedAnimals), inquiries: [], internationalApplications: [], flightVolunteers: []});
  await db.read();
  await updateStore(db, draft => {
    for (const key of ['internationalApplications', 'flightVolunteers']) {
      if (!Object.hasOwn(draft, key)) draft[key] = [];
      if (!Array.isArray(draft[key])) throw new Error(`The saved ${key} data must be an array. No data was overwritten.`);
    }
    if (!Array.isArray(draft.animals) || !Array.isArray(draft.inquiries)) throw new Error('Invalid saved rescue data. No data was overwritten.');
  });
  const csrf = randomBytes(32).toString('hex');
  const app = express();
  app.disable('x-powered-by');
  const access = createAccessPolicy({ production, publicUrl, adminPassword });
  if (production) app.set('trust proxy', 1);
  app.use(access.requestGuard);
  app.use(access.ownerGuard);
  app.use(express.json({limit: '12mb'}));

  function admin(req, res, next) {
    const value = req.get('x-studio-token') || '';
    const a = Buffer.from(value), b = Buffer.from(csrf);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return res.status(403).json({error: 'Open the story studio to continue.'});
    next();
  }

  app.get('/api/health', (req, res) => res.json({ok: true, app: 'Little Way Home'}));
  app.get('/api/animals', (req, res) => res.json({animals: readStore(db).animals}));
  app.get('/api/animals/:id', (req, res) => {
    const animal = readStore(db).animals.find(a => a.id === req.params.id);
    animal ? res.json({animal}) : res.status(404).json({error: 'This story could not be found.'});
  });
  app.post('/api/inquiries', async (req, res) => {
    const body = req.body || {};
    const fullName = text(body.fullName, 100), email = text(body.email, 254).toLowerCase(), city = text(body.city, 120), message = text(body.message, 2000), experience = text(body.experience, 500);
    if (!fullName || !city || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10 || body.consent !== true) throw failure(400, 'Add your name, a valid email, your city and a message of at least 10 characters, and agree to be contacted.');
    const id = randomUUID(), createdAt = new Date().toISOString();
    const inquiry = await updateStore(db, draft => {
      const animal = draft.animals.find(a => a.id === body.animalId);
      if (!animal) throw failure(400, 'Choose an animal first.');
      if (animal.status !== 'seeking-home') throw failure(400, 'This animal is not currently listed for adoption.');
      const record = {id, animalId: animal.id, animalName: animal.name, fullName, email, city, experience, message, isDemo: animal.isDemo, createdAt, status: 'new'};
      draft.inquiries.unshift(record);
      return record;
    });
    res.status(201).json({id: inquiry.id, message: inquiry.isDemo ? 'Your practice inquiry has been saved. This example is not a live adoption listing.' : 'Your adoption interest has been saved. The rescuer can review it in the story studio.'});
  });

  // Owner tools require a password on public hosting and the studio token for writes.
  app.get('/api/admin/session', (req, res) => {
    if (req.get('sec-fetch-site') === 'cross-site') return res.status(403).json({error: 'Open the story studio from this website.'});
    res.json({token: csrf});
  });
  registerInternationalRoutes(app, {db, admin});
  app.get('/api/admin/inquiries', admin, (req, res) => res.json({inquiries: readStore(db).inquiries}));
  app.patch('/api/admin/inquiries/:id', admin, async (req, res) => {
    if (!['new', 'contacted', 'closed'].includes(req.body.status)) throw failure(400, 'Choose a valid status.');
    const inquiry = await updateStore(db, draft => {
      const record = draft.inquiries.find(a => a.id === req.params.id);
      if (!record) throw failure(404, 'Inquiry not found.');
      record.status = req.body.status;
      return record;
    });
    res.json({inquiry});
  });
  app.post('/api/admin/images', admin, async (req, res) => {
    const match = typeof req.body.dataUrl === 'string' && req.body.dataUrl.match(/^data:image\/(png|jpeg|webp);base64,([a-zA-Z0-9+/=]+)$/);
    if (!match) throw failure(400, 'Choose a PNG, JPG or WebP image.');
    const bytes = Buffer.from(match[2], 'base64');
    if (bytes.length > 8 * 1024 * 1024 || bytes.length < 12) throw failure(400, 'Choose an image smaller than 8 MB.');
    const png = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    const jpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    const webp = bytes.subarray(0,4).toString() === 'RIFF' && bytes.subarray(8,12).toString() === 'WEBP';
    const ext = png ? 'png' : jpg ? 'jpg' : webp ? 'webp' : null;
    if (!ext) throw failure(400, 'This file does not appear to be a supported image.');
    const filename = `${randomUUID()}.${ext}`;
    if (imageStore) await imageStore.write(filename, bytes, ext === 'jpg' ? 'image/jpeg' : `image/${ext}`);
    else await writeFile(path.join(uploadDir, filename), bytes);
    res.status(201).json({url: `/uploads/${filename}`});
  });
  function validatedAnimal(body, previous) {
    const name = text(body.name, 60), species = text(body.species, 10), status = text(body.status, 30);
    if (!name || !['cat', 'dog'].includes(species) || !statuses.has(status)) throw failure(400, 'Add a name and choose a species and care status.');
    const beforeImage = imagePath(body.beforeImage), afterImage = imagePath(body.afterImage);
    if (!beforeImage || !afterImage) throw failure(400, 'Add both a before and an after image.');
    const story = text(body.story, 6000), summary = text(body.summary, 200);
    if (!summary || !story) throw failure(400, 'Add a short description and the animal’s story.');
    return {id: previous?.id || randomUUID(), name, species, status, age: text(body.age, 60), sex: text(body.sex, 30), location: text(body.location, 100), summary, story, needs: (Array.isArray(body.needs) ? body.needs : []).slice(0,8).map(v => text(v,200)).filter(Boolean), beforeImage, afterImage, composite: body.composite === true, photoLayout: body.photoLayout === 'paired' || (body.photoLayout === undefined && previous?.photoLayout === 'paired') ? 'paired' : 'slider', beforeLabel: text(body.beforeLabel,60) || 'Before rescue', afterLabel: text(body.afterLabel,60) || 'After care', photoNote: text(body.photoNote,200), isDemo: body.isDemo === true, timeline: (Array.isArray(body.timeline) ? body.timeline : []).slice(0,20).map(v => ({date: text(v.date,60), title: text(v.title,120), note: text(v.note,1000)})), updatedAt: new Date().toISOString()};
  }
  app.post('/api/admin/animals', admin, async (req, res) => {
    const animal = validatedAnimal(req.body || {});
    await updateStore(db, draft => { draft.animals.push(animal); });
    res.status(201).json({animal});
  });
  app.put('/api/admin/animals/:id', admin, async (req, res) => {
    const animal = await updateStore(db, draft => {
      const index = draft.animals.findIndex(a => a.id === req.params.id);
      if (index < 0) throw failure(404, 'Story not found.');
      const record = validatedAnimal(req.body || {}, draft.animals[index]);
      draft.animals[index] = record;
      return record;
    });
    res.json({animal});
  });
  app.delete('/api/admin/animals/:id', admin, async (req, res) => {
    await updateStore(db, draft => {
      const index = draft.animals.findIndex(a => a.id === req.params.id);
      if (index < 0) throw failure(404, 'Story not found.');
      draft.animals.splice(index, 1);
    });
    res.json({ok: true});
  });
  if (imageStore) app.get('/uploads/:filename', async (req, res) => {
    if (!/^[a-zA-Z0-9-]+\.(?:png|jpg|webp)$/.test(req.params.filename)) throw failure(404, 'Image not found.');
    const image = await imageStore.read(req.params.filename);
    res.set('Content-Type', image.contentType).set('Cache-Control', image.cacheControl || 'public, max-age=86400').send(image.bytes);
  });
  else app.use('/uploads', express.static(uploadDir, {dotfiles: 'deny', maxAge: '1d'}));
  app.get('/studio', (req, res) => res.sendFile(path.join(root, 'public', 'studio.html')));
  app.use(express.static(path.join(root, 'public'), {dotfiles: 'deny'}));
  app.use('/api', (req, res) => res.status(404).json({error: 'Not found.'}));
  app.use((error, req, res, next) => {
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    res.status(status).json({error: status >= 500 ? 'Something went wrong. Please try again.' : error.type === 'entity.too.large' ? 'This upload is too large.' : error.message});
  });
  return {app, db, isAllowedOrigin: access.isAllowedOrigin};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let storage = {};
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
  if (process.env.SUPABASE_URL || serviceKey) {
    if (!process.env.SUPABASE_URL || !serviceKey) throw new Error('Both Supabase server settings are required.');
    const { createSupabaseDatabase, createSupabaseImageStore } = await import('./cloud-storage.js');
    const cloud = { url: process.env.SUPABASE_URL, serviceKey };
    storage = {
      database: await createSupabaseDatabase({ ...cloud, initialData: { animals: structuredClone(seedAnimals), inquiries: [], internationalApplications: [], flightVolunteers: [], careCounts: {}, careRecent: [] } }),
      imageStore: createSupabaseImageStore(cloud),
    };
  }
  const {app, db, isAllowedOrigin} = await createApp(storage);
  const server = createServer(app);
  const io = await attachRealtime(server, { db, isAllowedOrigin });
  const port = Number(process.env.PORT || 4173);
  const hosted = process.env.NODE_ENV === 'production' || Boolean(process.env.RAILWAY_ENVIRONMENT_NAME || process.env.RENDER_EXTERNAL_URL);
  server.listen(port, hosted ? '0.0.0.0' : '127.0.0.1', (error) => {
    if (error) { console.error(`Unable to start Little Way Home: ${error.message}`); process.exitCode = 1; return; }
    console.log(`Little Way Home is running at http://127.0.0.1:${server.address().port}\nStory studio: http://127.0.0.1:${server.address().port}/studio`);
  });

  const shutdown = () => io.close(() => process.exit(0));
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}
