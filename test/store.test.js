import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  LIMITS,
  NOTE_COLORS,
  NotepaperError,
  NotepaperStore,
  STORE_VERSION,
} from '../src/host/store.js';

async function makeStoreFile() {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-notepaper-store-'));
  const file = join(dir, 'storages', 'notepaper', 'notes.json');
  return {
    file,
    cleanup: () => rm(dir, { recursive: true, force: true }),
  };
}

test('creates, persists, patches and deletes notes', async () => {
  const { file, cleanup } = await makeStoreFile();
  let tick = 0;
  const now = () => new Date(Date.UTC(2026, 11, 24, 8, 0, tick++));
  try {
    const store = new NotepaperStore(file, { now });
    assert.deepEqual(await store.list(), []);

    const created = await store.save({
      id: 'note-a',
      title: '  买菜  ',
      body: '牛奶\r\n鸡蛋',
      color: 'peach',
      pinned: true,
    });
    assert.equal(created.id, 'note-a');
    assert.equal(created.title, '买菜');
    assert.equal(created.body, '牛奶\n鸡蛋');
    assert.equal(created.color, 'peach');
    assert.equal(created.pinned, true);
    assert.equal(created.createdAt, '2026-12-24T08:00:00.000Z');
    assert.equal(created.updatedAt, '2026-12-24T08:00:00.000Z');

    const updated = await store.save({ id: 'note-a', body: '牛奶' });
    assert.equal(updated.title, '买菜');
    assert.equal(updated.color, 'peach');
    assert.equal(updated.pinned, true);
    assert.equal(updated.createdAt, created.createdAt);
    assert.equal(updated.updatedAt, '2026-12-24T08:00:01.000Z');

    const second = await store.save({ title: '想法', color: 'sky' });
    assert.match(second.id, /^[0-9a-f-]{36}$/);
    assert.equal(second.body, '');
    assert.equal(second.pinned, false);
    assert.equal(second.color, 'sky');

    const disk = JSON.parse(await readFile(file, 'utf8'));
    assert.equal(disk.version, STORE_VERSION);
    assert.equal(disk.notes.length, 2);

    const reloaded = new NotepaperStore(file);
    const notes = await reloaded.list();
    assert.equal(notes.length, 2);
    assert.deepEqual(
      notes.find(note => note.id === 'note-a'),
      updated,
    );

    assert.deepEqual(await reloaded.delete('note-a'), { id: 'note-a', deleted: true });
    assert.deepEqual(await reloaded.delete('note-a'), { id: 'note-a', deleted: false });
    assert.equal((await reloaded.list()).length, 1);
  } finally {
    await cleanup();
  }
});

test('rejects invalid notes and invalid ids without touching the store', async () => {
  const { file, cleanup } = await makeStoreFile();
  try {
    const store = new NotepaperStore(file);
    const badNotes = [
      [null, /note object/],
      [{ title: 42 }, /Title must be a string/],
      [{ title: 'x'.repeat(LIMITS.title + 1) }, /Title must be at most/],
      [{ body: 'x'.repeat(LIMITS.body + 1) }, /Body must be at most/],
      [{ body: { text: 'x' } }, /Body must be a string/],
      [{ color: 'black' }, /Color must be one of/],
      [{ pinned: 'yes' }, /Pinned must be a boolean/],
      [{ id: '../escape' }, /Note id is invalid/],
      [{ id: '' }, /Note id is invalid/],
    ];
    for (const [input, pattern] of badNotes) {
      await assert.rejects(store.save(input), error => {
        assert.ok(error instanceof NotepaperError);
        assert.equal(error.status, 400);
        assert.equal(error.code, 'invalid_note');
        assert.match(error.message, pattern);
        return true;
      });
    }
    await assert.rejects(store.delete('../escape'), error => {
      assert.ok(error instanceof NotepaperError);
      assert.equal(error.code, 'invalid_note');
      return true;
    });
    assert.deepEqual(await store.list(), []);
  } finally {
    await cleanup();
  }
});

test('normalizes text and ignores client timestamps and unknown fields', async () => {
  const { file, cleanup } = await makeStoreFile();
  try {
    const store = new NotepaperStore(file, { now: () => new Date('2026-12-24T09:30:00.000Z') });
    const created = await store.save({
      id: 'note-text',
      title: '第一行\r\n第二行',
      body: '甲\r\n乙\u0000丙',
      createdAt: '1999-01-01T00:00:00.000Z',
      updatedAt: '1999-01-01T00:00:00.000Z',
      injected: 'ignored',
    });
    assert.equal(created.title, '第一行 第二行');
    assert.equal(created.body, '甲\n乙丙');
    assert.equal(created.createdAt, '2026-12-24T09:30:00.000Z');
    assert.equal(created.updatedAt, '2026-12-24T09:30:00.000Z');
    assert.equal(created.injected, undefined);
  } finally {
    await cleanup();
  }
});

test('serializes overlapping saves without losing notes', async () => {
  const { file, cleanup } = await makeStoreFile();
  try {
    const store = new NotepaperStore(file);
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, index) => store.save({ id: `n-${index}`, title: `Note ${index}` })),
    );
    assert.equal(results.length, 8);
    const notes = await store.list();
    assert.equal(notes.length, 8);
    assert.equal(new Set(notes.map(note => note.id)).size, 8);
    const disk = JSON.parse(await readFile(file, 'utf8'));
    assert.equal(disk.notes.length, 8);
  } finally {
    await cleanup();
  }
});

test('quarantines a corrupt notes file and starts from an empty desk', async () => {
  const { file, cleanup } = await makeStoreFile();
  try {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, '{ this is not json', 'utf8');
    const store = new NotepaperStore(file);
    assert.deepEqual(await store.list(), []);
    const entries = await readdir(dirname(file));
    assert.ok(entries.some(name => name.startsWith('notes.json.corrupt-')));
    const note = await store.save({ title: '恢复' });
    assert.equal(note.title, '恢复');
    assert.equal((await store.list()).length, 1);
  } finally {
    await cleanup();
  }
});

test('keeps valid notes and backs up the file when individual entries are invalid', async () => {
  const { file, cleanup } = await makeStoreFile();
  const good = {
    id: 'good',
    title: 'Good',
    body: '',
    color: 'yellow',
    pinned: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  try {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(
      file,
      JSON.stringify({
        version: 1,
        notes: [
          good,
          { ...good, id: 'bad-color', color: 'neon' },
          { ...good, id: 'bad-title', title: 'x'.repeat(LIMITS.title + 1) },
          { ...good },
        ],
      }),
      'utf8',
    );

    const store = new NotepaperStore(file);
    assert.deepEqual((await store.list()).map(note => note.id), ['good']);
    const backups = (await readdir(dirname(file))).filter(name => name.startsWith('notes.json.corrupt-'));
    assert.equal(backups.length, 1);
    const backup = JSON.parse(await readFile(join(dirname(file), backups[0]), 'utf8'));
    assert.equal(backup.notes.length, 4, 'backup keeps every original entry');
    const cleaned = JSON.parse(await readFile(file, 'utf8'));
    assert.deepEqual(cleaned.notes.map(note => note.id), ['good']);

    await writeFile(
      file,
      JSON.stringify({ version: 1, notes: [{ ...good, id: 'oversized', title: 'x'.repeat(LIMITS.title + 1) }] }),
      'utf8',
    );
    const second = new NotepaperStore(file);
    assert.deepEqual(await second.list(), []);
    const backupsAfterSecond = (await readdir(dirname(file))).filter(name => name.startsWith('notes.json.corrupt-'));
    assert.equal(backupsAfterSecond.length, 2, 'a second repair never overwrites the first backup');
    assert.deepEqual(JSON.parse(await readFile(file, 'utf8')).notes, []);
  } finally {
    await cleanup();
  }
});

test('enforces the note limit for creation while allowing edits', async () => {
  const { file, cleanup } = await makeStoreFile();
  try {
    const notes = Array.from({ length: LIMITS.notes }, (_, index) => ({
      id: `seed-${index}`,
      title: `Seed ${index}`,
      body: '',
      color: NOTE_COLORS[index % NOTE_COLORS.length],
      pinned: false,
      createdAt: '2026-12-24T00:00:00.000Z',
      updatedAt: '2026-12-24T00:00:00.000Z',
    }));
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify({ version: 1, notes }), 'utf8');
    const store = new NotepaperStore(file);
    await assert.rejects(store.save({ title: 'Too many' }), error => {
      assert.ok(error instanceof NotepaperError);
      assert.equal(error.status, 409);
      assert.equal(error.code, 'note_limit');
      return true;
    });
    const edited = await store.save({ id: 'seed-0', title: 'Edited seed' });
    assert.equal(edited.title, 'Edited seed');
    assert.equal(edited.createdAt, '2026-12-24T00:00:00.000Z');
  } finally {
    await cleanup();
  }
});
