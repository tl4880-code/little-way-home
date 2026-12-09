// Every write shares one queue. Cloud stores additionally use database-level CAS.
const queues = new WeakMap();
const pendingCommitted = new WeakMap();

// Low.write needs its draft in db.data. Readers keep the previous committed
// snapshot until that asynchronous write finishes; cloud stores already do this.
export function readStore(db) {
  return pendingCommitted.has(db) ? pendingCommitted.get(db) : db.data;
}

export function updateStore(db, change) {
  if (typeof db.transact === 'function') return db.transact(change);
  const next = (queues.get(db) || Promise.resolve()).then(async () => {
    const previous = db.data;
    const draft = structuredClone(previous);
    const result = change(draft);
    if (result && typeof result.then === 'function') throw new Error('Store changes must be synchronous.');
    pendingCommitted.set(db, previous);
    db.data = draft;
    try { await db.write(); }
    catch (error) { db.data = previous; throw error; }
    finally { pendingCommitted.delete(db); }
    return result;
  });
  queues.set(db, next.catch(() => {}));
  return next;
}
