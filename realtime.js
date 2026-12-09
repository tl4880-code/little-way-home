import { randomUUID } from 'node:crypto';
import { Server } from 'socket.io';
import { readStore, updateStore } from './store-update.js';

const kinds = new Set(['love', 'cheering', 'home']);
const socketCooldown = 2000;
const ipWindow = 60_000;
const ipLimit = 30;

export async function attachRealtime(httpServer, { db, isAllowedOrigin, clientAddress = req => req.socket.remoteAddress || 'unknown' }) {
  if (typeof isAllowedOrigin !== 'function') throw new Error('Realtime connections need an origin check.');

  await updateStore(db, draft => {
    if (!Object.hasOwn(draft, 'careCounts')) draft.careCounts = {};
    if (!Object.hasOwn(draft, 'careRecent')) draft.careRecent = [];
    if (!draft.careCounts || typeof draft.careCounts !== 'object' || Array.isArray(draft.careCounts) || !Array.isArray(draft.careRecent)) {
      throw new Error('Saved care counts and recent activity have an invalid format. No data was overwritten.');
    }
  });

  const realDogs = (data = readStore(db)) => data.animals.filter(animal => animal.species === 'dog' && animal.isDemo !== true);
  const validCount = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const ipActivity = new Map(); // Temporary abuse protection; never written to the database.

  const io = new Server(httpServer, {
    maxHttpBufferSize: 4096,
    allowRequest: (req, callback) => {
      let allowed = false;
      try { allowed = isAllowedOrigin(req) === true; } catch { /* Deny failed checks. */ }
      callback(null, allowed);
    },
  });

  function snapshot() {
    const data = readStore(db);
    const dogs = realDogs(data);
    return {
      animals: dogs.map(animal => ({ id: animal.id, name: animal.name, total: validCount(data.careCounts[animal.id]) })),
      visitors: io.sockets.sockets.size,
      recent: data.careRecent.filter(event => event && kinds.has(event.kind) && dogs.some(animal => animal.id === event.animalId))
        .slice(0, 12).map(event => ({
          id: event.id, animalId: event.animalId,
          animalName: dogs.find(animal => animal.id === event.animalId).name,
          kind: event.kind, createdAt: event.createdAt,
        })),
    };
  }
  const broadcast = () => io.emit('care:state', snapshot());

  io.on('connection', socket => {
    let lastSent = 0;
    const ip = clientAddress(socket.request);
    broadcast();
    socket.on('disconnect', broadcast);

    socket.on('care:send', (payload, acknowledge) => {
      const reply = value => { if (typeof acknowledge === 'function') acknowledge(value); };
      const reject = error => reply({ ok: false, error });
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)
        || Object.keys(payload).length !== 2 || !Object.hasOwn(payload, 'animalId') || !Object.hasOwn(payload, 'kind')
        || typeof payload.animalId !== 'string' || payload.animalId.length > 100 || !kinds.has(payload.kind)) {
        return reject('Choose a dog and one of the three care buttons.');
      }
      if (!realDogs().some(animal => animal.id === payload.animalId)) return reject('Choose one of the real rescue dogs.');

      const now = Date.now();
      if (now - lastSent < socketCooldown) return reject('Give it a moment before sending more love.');
      for (const [address, activity] of ipActivity) if (now - activity.startedAt >= ipWindow) ipActivity.delete(address);
      const activity = ipActivity.get(ip) || { startedAt: now, count: 0 };
      if (activity.count >= ipLimit) return reject('Lots of love from this connection. Please try again in a minute.');
      lastSent = now;
      activity.count += 1;
      ipActivity.set(ip, activity);

      const id = randomUUID(), createdAt = new Date().toISOString();
      updateStore(db, draft => {
        const animal = draft.animals.find(item => item.id === payload.animalId && item.species === 'dog' && item.isDemo !== true);
        if (!animal) throw new Error('This dog is no longer in the care board.');
        const total = validCount(draft.careCounts[animal.id]);
        if (total === Number.MAX_SAFE_INTEGER) throw new Error('This counter is full.');
        draft.careCounts[animal.id] = total + 1;
        draft.careRecent = [{ id, animalId: animal.id, animalName: animal.name, kind: payload.kind, createdAt }, ...draft.careRecent].slice(0, 12);
      }).then(() => {
        broadcast();
        reply({ ok: true });
      }).catch(() => reject('Your care could not be saved. Please try again shortly.'));
    });
  });

  return io;
}
