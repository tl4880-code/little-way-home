import { randomUUID } from 'node:crypto';
import { Server } from 'socket.io';

const kinds = new Set(['love', 'cheering', 'home']);
const socketCooldown = 2000;
const ipWindow = 60_000;
const ipLimit = 30;

export async function attachRealtime(httpServer, { db, isAllowedOrigin }) {
  if (typeof isAllowedOrigin !== 'function') throw new Error('Realtime connections need an origin check.');

  // Add only our two fields. Existing stories and private forms remain untouched.
  let changed = false;
  if (!Object.hasOwn(db.data, 'careCounts')) { db.data.careCounts = {}; changed = true; }
  if (!Object.hasOwn(db.data, 'careRecent')) { db.data.careRecent = []; changed = true; }
  if (!db.data.careCounts || typeof db.data.careCounts !== 'object' || Array.isArray(db.data.careCounts) || !Array.isArray(db.data.careRecent)) {
    throw new Error('Saved care counts and recent activity have an invalid format. No data was overwritten.');
  }
  if (changed) await db.write();

  const realDogs = () => db.data.animals.filter(animal => animal.species === 'dog' && animal.isDemo !== true);
  const validCount = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  let counts = { ...db.data.careCounts };
  let recent = [...db.data.careRecent];
  let writes = Promise.resolve();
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
    const dogs = realDogs();
    return {
      animals: dogs.map(animal => ({ id: animal.id, name: animal.name, total: validCount(counts[animal.id]) })),
      visitors: io.sockets.sockets.size,
      recent: recent.filter(event => event && kinds.has(event.kind) && dogs.some(animal => animal.id === event.animalId))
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
    const ip = socket.request.socket.remoteAddress || 'unknown';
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

      // Keep writes in order so simultaneous visitors cannot lose an increment.
      writes = writes.then(async () => {
        const animal = realDogs().find(item => item.id === payload.animalId);
        if (!animal) return reject('This dog is no longer in the care board.');
        const total = validCount(counts[animal.id]);
        if (total === Number.MAX_SAFE_INTEGER) return reject('This care counter cannot accept more activity right now.');
        const nextCounts = { ...counts, [animal.id]: total + 1 };
        const nextRecent = [{ id: randomUUID(), animalId: animal.id, animalName: animal.name, kind: payload.kind, createdAt: new Date().toISOString() }, ...recent].slice(0, 12);
        const previousCounts = db.data.careCounts, previousRecent = db.data.careRecent;
        db.data.careCounts = nextCounts;
        db.data.careRecent = nextRecent;
        try {
          await db.write();
        } catch {
          // Only restore care data. A separate owner action may have changed a story.
          db.data.careCounts = previousCounts;
          db.data.careRecent = previousRecent;
          return reject('Your care could not be saved. Please try again shortly.');
        }
        counts = nextCounts;
        recent = nextRecent;
        broadcast();
        reply({ ok: true });
      }).catch(() => reject('Your care could not be saved. Please try again shortly.'));
    });
  });

  return io;
}
