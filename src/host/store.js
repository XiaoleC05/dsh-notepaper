// File-backed note store for dsh-notepaper.
import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export const STORE_VERSION = 1;
export const NOTE_COLORS = Object.freeze([
  'yellow',
  'peach',
  'rose',
  'mint',
  'sky',
  'lavender',
  'cream',
]);
export const LIMITS = Object.freeze({
  notes: 1000,
  title: 160,
  body: 20000,
});

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

export class NotepaperError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'NotepaperError';
    this.status = status;
    this.code = code;
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function copyNote(note) {
  return { ...note };
}

function normalizeTitle(value) {
  const text = value.replace(/[\r\n]+/g, ' ').replace(/\u0000/g, '').trim();
  if (text.length > LIMITS.title) {
    throw new NotepaperError(400, 'invalid_note', `Title must be at most ${LIMITS.title} characters`);
  }
  return text;
}

function normalizeBody(value) {
  const text = value.replace(/\r\n?/g, '\n').replace(/\u0000/g, '');
  if (text.length > LIMITS.body) {
    throw new NotepaperError(400, 'invalid_note', `Body must be at most ${LIMITS.body} characters`);
  }
  return text;
}

function normalizeColor(value) {
  if (typeof value !== 'string' || !NOTE_COLORS.includes(value)) {
    throw new NotepaperError(400, 'invalid_note', `Color must be one of: ${NOTE_COLORS.join(', ')}`);
  }
  return value;
}

function normalizePinned(value) {
  if (typeof value !== 'boolean') {
    throw new NotepaperError(400, 'invalid_note', 'Pinned must be a boolean');
  }
  return value;
}

/**
 * Validate the fields a client supplied. Omitted fields stay undefined so an
 * update can preserve them; a new note gets defaults in applyNote().
 * @param {unknown} input
 */
function readFields(input) {
  if (!isRecord(input)) {
    throw new NotepaperError(400, 'invalid_note', 'A note object is required');
  }
  const fields = {};
  if (hasOwn(input, 'id') && input.id !== undefined && input.id !== null) {
    if (typeof input.id !== 'string' || !ID_PATTERN.test(input.id)) {
      throw new NotepaperError(400, 'invalid_note', 'Note id is invalid');
    }
    fields.id = input.id;
  }
  if (hasOwn(input, 'title') && input.title !== undefined && input.title !== null) {
    if (typeof input.title !== 'string') {
      throw new NotepaperError(400, 'invalid_note', 'Title must be a string');
    }
    fields.title = normalizeTitle(input.title);
  }
  if (hasOwn(input, 'body') && input.body !== undefined && input.body !== null) {
    if (typeof input.body !== 'string') {
      throw new NotepaperError(400, 'invalid_note', 'Body must be a string');
    }
    fields.body = normalizeBody(input.body);
  }
  if (hasOwn(input, 'color') && input.color !== undefined && input.color !== null) {
    fields.color = normalizeColor(input.color);
  }
  if (hasOwn(input, 'pinned') && input.pinned !== undefined && input.pinned !== null) {
    fields.pinned = normalizePinned(input.pinned);
  }
  return fields;
}

function isStoredNote(value) {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    ID_PATTERN.test(value.id) &&
    typeof value.title === 'string' &&
    value.title.length <= LIMITS.title &&
    typeof value.body === 'string' &&
    value.body.length <= LIMITS.body &&
    NOTE_COLORS.includes(value.color) &&
    typeof value.pinned === 'boolean' &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string' &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    Number.isFinite(Date.parse(value.updatedAt))
  );
}

async function readState(file) {
  let raw;
  try {
    raw = await readFile(file, 'utf8');
  } catch (error) {
    if (error && error.code === 'ENOENT') return { version: STORE_VERSION, notes: [] };
    throw error;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    await quarantine(file);
    return { version: STORE_VERSION, notes: [] };
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.notes) || (parsed.version !== undefined && parsed.version !== STORE_VERSION)) {
    await quarantine(file);
    return { version: STORE_VERSION, notes: [] };
  }
  const seen = new Set();
  const notes = [];
  let repaired = false;
  for (const item of parsed.notes) {
    if (!isStoredNote(item) || seen.has(item.id)) {
      repaired = true;
      continue;
    }
    seen.add(item.id);
    notes.push(copyNote(item));
  }
  if (repaired) {
    // Keep the original readable notes plus a full backup of the file that
    // contained the damaged/duplicate entries. Never drop data silently.
    await copyFile(file, await backupPath(file));
    await writeState(file, { notes });
  }
  return { version: STORE_VERSION, notes };
}

async function backupPath(file) {
  const suffix = new Date().toISOString().replace(/[:.]/g, '-');
  return `${file}.corrupt-${suffix}-${randomUUID().slice(0, 8)}`;
}

async function quarantine(file) {
  await rename(file, await backupPath(file));
}

async function writeState(file, state) {
  await mkdir(dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${randomUUID()}.tmp`;
  const body = `${JSON.stringify({ version: STORE_VERSION, notes: state.notes }, null, 2)}\n`;
  try {
    await writeFile(temp, body, 'utf8');
    await rename(temp, file);
  } catch (error) {
    try {
      await rename(temp, `${temp}.failed`);
    } catch {
      /* best-effort cleanup */
    }
    throw error;
  }
}

export class NotepaperStore {
  /**
   * @param {string} file - JSON file path.
   * @param {{ now?: () => Date }} [options]
   */
  constructor(file, options = {}) {
    if (typeof file !== 'string' || file.trim() === '') throw new TypeError('NotepaperStore requires a file path');
    this.file = file;
    this.now = typeof options.now === 'function' ? options.now : () => new Date();
    this.state = null;
    this.tail = Promise.resolve();
  }

  #enqueue(work) {
    const run = this.tail.then(work, work);
    this.tail = run.catch(() => {});
    return run;
  }

  async #load() {
    if (this.state === null) this.state = await readState(this.file);
    return this.state;
  }

  #nowIso() {
    const value = this.now();
    return (value instanceof Date ? value : new Date(value)).toISOString();
  }

  /** @returns {Promise<Array<{id:string,title:string,body:string,color:string,pinned:boolean,createdAt:string,updatedAt:string}>>} */
  list() {
    return this.#enqueue(async () => {
      const state = await this.#load();
      return state.notes.map(copyNote);
    });
  }

  /**
   * Create or update a note. An omitted field is preserved on updates and
   * defaults for new notes. Timestamps are always assigned by the server.
   * @param {unknown} input
   */
  save(input) {
    return this.#enqueue(async () => {
      const state = await this.#load();
      const fields = readFields(input);
      const existing = fields.id === undefined ? undefined : state.notes.find(note => note.id === fields.id);
      if (existing === undefined && state.notes.length >= LIMITS.notes) {
        throw new NotepaperError(409, 'note_limit', `At most ${LIMITS.notes} notes are supported`);
      }

      const timestamp = this.#nowIso();
      const saved = existing
        ? {
            id: existing.id,
            title: fields.title === undefined ? existing.title : fields.title,
            body: fields.body === undefined ? existing.body : fields.body,
            color: fields.color === undefined ? existing.color : fields.color,
            pinned: fields.pinned === undefined ? existing.pinned : fields.pinned,
            createdAt: existing.createdAt,
            updatedAt: timestamp,
          }
        : {
            id: fields.id ?? randomUUID(),
            title: fields.title ?? '',
            body: fields.body ?? '',
            color: fields.color ?? 'yellow',
            pinned: fields.pinned ?? false,
            createdAt: timestamp,
            updatedAt: timestamp,
          };

      const notes = existing
        ? state.notes.map(note => (note.id === saved.id ? saved : note))
        : [...state.notes, saved];
      await writeState(this.file, { notes });
      this.state = { version: STORE_VERSION, notes };
      return copyNote(saved);
    });
  }

  /**
   * Delete a note. Deleting an unknown id is an idempotent no-op.
   * @param {string} id
   */
  delete(id) {
    return this.#enqueue(async () => {
      if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
        throw new NotepaperError(400, 'invalid_note', 'Note id is invalid');
      }
      const state = await this.#load();
      const exists = state.notes.some(note => note.id === id);
      if (!exists) return { id, deleted: false };
      const notes = state.notes.filter(note => note.id !== id);
      await writeState(this.file, { notes });
      this.state = { version: STORE_VERSION, notes };
      return { id, deleted: true };
    });
  }
}
