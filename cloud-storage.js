import { randomUUID } from 'node:crypto';

const defaultTable = 'little_way_home_state';
const defaultCommitFunction = 'little_way_home_commit';
const defaultConfirmFunction = 'little_way_home_confirm';
const maxImageBytes = 8 * 1024 * 1024;
const identifier = /^[a-z][a-z0-9_]*$/;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const imageName = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(png|jpe?g|webp)$/i;
const imageTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);

export class CloudStorageError extends Error {
  constructor(message, { code = 'CLOUD_STORAGE_ERROR', status = 503, uncertain = false } = {}) {
    super(message);
    this.name = 'CloudStorageError';
    this.code = code;
    this.status = status;
    this.uncertain = uncertain;
  }
}

export class StorageConflictError extends CloudStorageError {
  constructor() {
    super('The saved state changed. Please try again.', { code: 'STATE_CONFLICT', status: 409 });
    this.name = 'StorageConflictError';
  }
}

function documentCopy(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new CloudStorageError('Saved state must be a JSON object.', { code: 'INVALID_STATE' });
  }
  try {
    const result = JSON.parse(JSON.stringify(value));
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error();
    return result;
  } catch {
    throw new CloudStorageError('Saved state must contain JSON-compatible values.', { code: 'INVALID_STATE' });
  }
}

function makeTransport({ url, serviceKey, fetchImpl = globalThis.fetch, timeoutMs = 8000 }) {
  let parsed;
  try { parsed = new URL(url); } catch { /* A configuration error is reported below. */ }
  if (!parsed || parsed.protocol !== 'https:' || parsed.username || parsed.password
    || !['', '/'].includes(parsed.pathname) || parsed.search || parsed.hash) {
    throw new CloudStorageError('Configure an HTTPS Supabase project URL without a path.', { code: 'CLOUD_CONFIGURATION' });
  }
  if (typeof serviceKey !== 'string' || !serviceKey.trim() || serviceKey.startsWith('sb_publishable_') || typeof fetchImpl !== 'function'
    || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1) {
    throw new CloudStorageError('Configure the server-only Supabase key and request timeout.', { code: 'CLOUD_CONFIGURATION' });
  }
  const base = parsed.origin;
  // New secret API keys are not JWTs; the Supabase gateway maps apikey to
  // service_role. Legacy service-role JWTs additionally use Authorization.
  const authorization = serviceKey.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${serviceKey}` };
  return async function request(route, { method = 'GET', headers = {}, body, consume = response => response } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    timer.unref?.();
    try {
      // Never follow a redirect while carrying a server credential.
      const response = await fetchImpl(`${base}${route}`, {
        method, redirect: 'error', signal: controller.signal,
        headers: { apikey: serviceKey, ...authorization, ...headers },
        ...(body === undefined ? {} : { body }),
      });
      return await consume(response);
    } catch (error) {
      if (error instanceof CloudStorageError) throw error;
      throw new CloudStorageError('Cloud storage could not be reached.', { code: 'CLOUD_CONNECTION', uncertain: method !== 'GET' });
    } finally {
      clearTimeout(timer);
    }
  };
}

async function jsonResponse(response) {
  if (!response.ok) {
    // Do not expose response bodies: they can contain database or credential details.
    await response.body?.cancel();
    throw new CloudStorageError('Cloud storage rejected the request.', {
      code: 'CLOUD_RESPONSE', status: response.status === 404 ? 404 : 503,
      uncertain: response.status >= 500 || response.status === 408,
    });
  }
  try { return await response.json(); } catch {
    throw new CloudStorageError('Cloud storage returned an invalid response.', { code: 'CLOUD_RESPONSE', uncertain: true });
  }
}

function validRevision(value, allowZero = false) {
  return Number.isSafeInteger(value) && value >= (allowZero ? 0 : 1);
}

/** A lowdb-compatible adapter. Concurrent application updates should use db.transact. */
export class SupabaseStateAdapter {
  constructor({ table = defaultTable, commitFunction = defaultCommitFunction, confirmFunction = defaultConfirmFunction, stateId = 'main', ...transport }) {
    if (![table, commitFunction, confirmFunction].every(name => typeof name === 'string' && identifier.test(name))
      || typeof stateId !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(stateId)) {
      throw new CloudStorageError('Configure valid cloud state identifiers.', { code: 'CLOUD_CONFIGURATION' });
    }
    this.table = table;
    this.commitFunction = commitFunction;
    this.confirmFunction = confirmFunction;
    this.stateId = stateId;
    this.request = makeTransport(transport);
    this.revision = null;
  }

  async read() {
    const query = new URLSearchParams({ id: `eq.${this.stateId}`, select: 'payload,revision,operation_id', limit: '1' });
    const rows = await this.request(`/rest/v1/${this.table}?${query}`, { consume: jsonResponse });
    if (!Array.isArray(rows) || rows.length > 1) throw new CloudStorageError('Cloud state has an invalid format.', { code: 'INVALID_STATE' });
    if (rows.length === 0) { this.revision = 0; return null; }
    const row = rows[0];
    if (!row || !validRevision(row.revision) || typeof row.operation_id !== 'string' || !uuid.test(row.operation_id)) {
      throw new CloudStorageError('Cloud state metadata has an invalid format.', { code: 'INVALID_STATE' });
    }
    const payload = documentCopy(row.payload);
    this.revision = row.revision;
    return payload;
  }

  async receipt(operationId, expectedRevision, payload) {
    // PostgreSQL hashes its canonical JSONB representation, so confirmation also
    // checks the exact payload on the server rather than trusting an ID alone.
    const result = await this.request(`/rest/v1/rpc/${this.confirmFunction}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, consume: jsonResponse,
      body: JSON.stringify({ p_state_id: this.stateId, p_expected_revision: expectedRevision, p_payload: payload, p_operation_id: operationId }),
    });
    if (result?.confirmed === false) return false;
    if (result?.confirmed !== true || result.operation_id !== operationId || result.revision !== expectedRevision + 1) {
      throw new CloudStorageError('Cloud operation receipt did not match the attempted save.', { code: 'INVALID_RECEIPT' });
    }
    return true;
  }

  async commit(data, { expectedRevision = this.revision, operationId = randomUUID() } = {}) {
    if (!validRevision(expectedRevision, true) || expectedRevision >= Number.MAX_SAFE_INTEGER
      || typeof operationId !== 'string' || !uuid.test(operationId)) {
      throw new CloudStorageError('Read cloud state before attempting a versioned save.', { code: 'INVALID_REVISION' });
    }
    operationId = operationId.toLowerCase();
    const payload = documentCopy(data);
    try {
      const result = await this.request(`/rest/v1/rpc/${this.commitFunction}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_state_id: this.stateId, p_expected_revision: expectedRevision, p_payload: payload, p_operation_id: operationId }),
        consume: jsonResponse,
      });
      if (result?.applied === false && result.conflict === true) throw new StorageConflictError();
      if (result?.applied !== true || result.revision !== expectedRevision + 1 || result.operation_id !== operationId) {
        throw new CloudStorageError('Cloud storage did not confirm this save.', { code: 'INVALID_COMMIT_RESPONSE', uncertain: true });
      }
    } catch (error) {
      if (error instanceof StorageConflictError || !error.uncertain) throw error;
      // The RPC records this receipt atomically with the state. Even if a later
      // operation already changed the row, this proves our own save succeeded.
      let confirmed = false;
      try { confirmed = await this.receipt(operationId, expectedRevision, payload); } catch { /* Preserve an explicitly uncertain outcome. */ }
      if (!confirmed) {
        throw new CloudStorageError('The cloud save could not be confirmed. Refresh before trying again.', { code: 'CLOUD_WRITE_UNCONFIRMED', uncertain: true });
      }
    }
    this.revision = expectedRevision + 1;
    return { revision: this.revision, operationId, payload };
  }

  async write(data) { await this.commit(data); }
}

class SupabaseDatabase {
  constructor(adapter, { conflictRetries = 4 } = {}) {
    if (!Number.isSafeInteger(conflictRetries) || conflictRetries < 0 || conflictRetries > 10) {
      throw new CloudStorageError('Configure a bounded conflict retry count.', { code: 'CLOUD_CONFIGURATION' });
    }
    this.adapter = adapter;
    this.conflictRetries = conflictRetries;
    this.data = null;
    this.revision = 0;
    this.committed = null;
    this.queue = Promise.resolve();
  }

  enqueue(task) {
    const pending = this.queue.then(task);
    this.queue = pending.catch(() => {});
    return pending;
  }

  publish(data, revision = this.adapter.revision) {
    this.committed = documentCopy(data);
    this.data = documentCopy(data);
    this.revision = revision;
  }

  async initialize(initialData) {
    const existing = await this.adapter.read();
    if (existing !== null) { this.publish(existing); return; }
    const seed = documentCopy(initialData);
    try {
      const saved = await this.adapter.commit(seed, { expectedRevision: 0 });
      this.publish(saved.payload, saved.revision);
    } catch (error) {
      if (!(error instanceof StorageConflictError)) throw error;
      const winner = await this.adapter.read();
      if (winner === null) throw new CloudStorageError('Cloud state initialization could not be confirmed.', { code: 'MISSING_STATE' });
      this.publish(winner);
    }
  }

  read() {
    return this.enqueue(async () => {
      const data = await this.adapter.read();
      if (data === null) throw new CloudStorageError('Previously initialized cloud state is missing.', { code: 'MISSING_STATE' });
      this.publish(data);
    });
  }

  // Compatibility for startup migrations and existing Low callers. A stale
  // whole-document write fails instead of silently overwriting newer records.
  async write() {
    let draft;
    try { draft = documentCopy(this.data); } catch (error) {
      this.data = documentCopy(this.committed);
      throw error;
    }
    const expectedRevision = this.revision;
    return this.enqueue(async () => {
      try {
        const saved = await this.adapter.commit(draft, { expectedRevision });
        this.publish(saved.payload, saved.revision);
      } catch (error) {
        this.data = documentCopy(this.committed);
        throw error;
      }
    });
  }

  /** The callback must be synchronous and free of external side effects. */
  transact(mutator) {
    if (typeof mutator !== 'function') return Promise.reject(new TypeError('A transaction needs a synchronous callback.'));
    return this.enqueue(async () => {
      for (let attempt = 0; attempt <= this.conflictRetries; attempt += 1) {
        const latest = await this.adapter.read();
        if (latest === null) throw new CloudStorageError('Previously initialized cloud state is missing.', { code: 'MISSING_STATE' });
        this.publish(latest);
        const draft = documentCopy(latest);
        const result = mutator(draft);
        if (result && typeof result.then === 'function') {
          // Observe a possible rejected Promise without accepting async mutations.
          Promise.resolve(result).catch(() => {});
          throw new TypeError('Cloud transaction callbacks must be synchronous.');
        }
        try {
          const saved = await this.adapter.commit(draft, { expectedRevision: this.revision });
          this.publish(saved.payload, saved.revision);
          return result;
        } catch (error) {
          if (!(error instanceof StorageConflictError) || attempt === this.conflictRetries) throw error;
        }
      }
    });
  }

  update(mutator) { return this.transact(mutator); }
}

/** Reads existing state first; seeds only through an insert-if-absent CAS. */
export async function createSupabaseDatabase({ initialData, conflictRetries, ...options }) {
  const database = new SupabaseDatabase(new SupabaseStateAdapter(options), { conflictRetries });
  await database.initialize(initialData);
  return database;
}

function checkedImage(filename, value, contentType) {
  const match = typeof filename === 'string' && filename.match(imageName);
  const bytes = Buffer.from(value);
  const type = String(contentType || '').split(';')[0].trim().toLowerCase();
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const jpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP';
  const actual = png ? 'image/png' : jpg ? 'image/jpeg' : webp ? 'image/webp' : '';
  const extensionType = match && ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' })[match[1].toLowerCase()];
  if (!match || bytes.length < 12 || bytes.length > maxImageBytes || !imageTypes.has(type) || actual !== type || extensionType !== type) {
    throw new CloudStorageError('Choose a supported image smaller than 8 MB.', { code: 'INVALID_IMAGE', status: 400 });
  }
  return { bytes, contentType: type };
}

async function imageBytes(response) {
  if (Number(response.headers.get('content-length')) > maxImageBytes) throw new CloudStorageError('Stored image exceeds the size limit.', { code: 'INVALID_IMAGE' });
  if (!response.body) throw new CloudStorageError('Stored image is empty.', { code: 'INVALID_IMAGE' });
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxImageBytes) { await reader.cancel(); throw new CloudStorageError('Stored image exceeds the size limit.', { code: 'INVALID_IMAGE' }); }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks, total);
}

export function createSupabaseImageStore({ bucket = 'rescue-uploads', ...options }) {
  if (typeof bucket !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,62}$/.test(bucket)) {
    throw new CloudStorageError('Configure a valid private image bucket.', { code: 'CLOUD_CONFIGURATION' });
  }
  const request = makeTransport(options);
  const objectPath = filename => {
    if (typeof filename !== 'string' || !imageName.test(filename)) throw new CloudStorageError('Image not found.', { code: 'INVALID_IMAGE_NAME', status: 404 });
    return `${encodeURIComponent(bucket)}/${encodeURIComponent(filename)}`;
  };
  async function read(filename) {
    return request(`/storage/v1/object/authenticated/${objectPath(filename)}`, { consume: async response => {
      if (!response.ok) {
        await response.body?.cancel();
        throw new CloudStorageError(response.status === 404 ? 'Image not found.' : 'Stored image could not be loaded.', { code: 'IMAGE_READ_FAILED', status: response.status === 404 ? 404 : 503 });
      }
      const image = checkedImage(filename, await imageBytes(response), response.headers.get('content-type'));
      return { ...image, cacheControl: 'public, max-age=86400, immutable' };
    } });
  }
  return {
    async write(filename, value, contentType) {
      const path = objectPath(filename);
      const image = checkedImage(filename, value, contentType);
      try {
        const response = await request(`/storage/v1/object/${path}`, {
          method: 'POST', headers: { 'Content-Type': image.contentType, 'x-upsert': 'false', 'cache-control': '86400' }, body: image.bytes,
        });
        await response.body?.cancel();
        if (!response.ok) throw new CloudStorageError('The image upload was not confirmed.', { code: 'IMAGE_WRITE_FAILED', uncertain: response.status >= 500 || response.status === 408 || response.status === 409 });
      } catch (error) {
        if (!error.uncertain) throw error;
        let existing;
        try { existing = await read(filename); } catch { /* Do not retry an unconfirmed upload with a new identity. */ }
        if (!existing || existing.contentType !== image.contentType || !existing.bytes.equals(image.bytes)) {
          throw new CloudStorageError('The image upload could not be confirmed. Please try again.', { code: 'IMAGE_WRITE_UNCONFIRMED', uncertain: true });
        }
      }
    },
    read,
  };
}
