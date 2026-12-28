import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { API_PREFIX, createApiHandler } from '../src/host/http.js';
import { NotepaperStore } from '../src/host/store.js';
import { apply, inject, name } from '../index.js';

const OWNER = Object.freeze({ principal: { kind: 'owner' } });
const GUEST = Object.freeze({ principal: { kind: 'guest' } });

async function withApi(peer, run) {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-notepaper-http-'));
  const store = new NotepaperStore(join(dir, 'notes.json'));
  const handler = createApiHandler(store, { logger: { error() {} } });
  const server = http.createServer((req, res) => handler(req, res, peer));
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(base, store);
  } finally {
    await new Promise(resolve => {
      server.close(resolve);
      if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    });
    await rm(dir, { recursive: true, force: true });
  }
}

function postJson(base, path, body, headers = {}) {
  return fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base, ...headers },
    body: JSON.stringify(body),
  });
}

test('host entry mounts the notes API under the expected prefix', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-notepaper-entry-'));
  const file = join(dir, 'storages', 'notepaper', 'notes.json');
  try {
    assert.equal(name, 'notepaper');
    assert.deepEqual(inject, ['webServer']);
    const routes = [];
    const ctx = {
      effect(fn) {
        return fn();
      },
      webServer: {
        register(spec) {
          routes.push(spec);
          return () => {};
        },
      },
    };
    apply(ctx, { storageFile: file });
    assert.equal(routes.length, 1);
    assert.equal(routes[0].kind, 'prefix');
    assert.equal(routes[0].path, API_PREFIX);
    assert.equal(routes[0].auth, 'required');
    assert.equal(typeof routes[0].handler, 'function');

    const server = http.createServer((req, res) => routes[0].handler(req, res, OWNER));
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    try {
      const response = await fetch(`http://127.0.0.1:${server.address().port}${API_PREFIX}/health`);
      assert.equal(response.status, 200);
      assert.equal((await response.json()).service, 'notepaper');
    } finally {
      await new Promise(resolve => {
        server.close(resolve);
        if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
      });
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('serves owner health, state, save and delete requests', async () => {
  await withApi(OWNER, async base => {
    let response = await fetch(base + `${API_PREFIX}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, service: 'notepaper', api: 1 });

    response = await fetch(base + `${API_PREFIX}/state`);
    assert.equal(response.status, 200);
    let payload = await response.json();
    assert.equal(payload.ok, true);
    assert.deepEqual(payload.notes, []);

    response = await postJson(base, `${API_PREFIX}/notes/save`, {
      note: { id: 'note-http', title: '待办', body: '写测试', color: 'sky', pinned: true },
    });
    assert.equal(response.status, 200);
    payload = await response.json();
    assert.equal(payload.ok, true);
    assert.equal(payload.note.id, 'note-http');
    assert.equal(payload.note.title, '待办');
    assert.equal(payload.note.color, 'sky');
    assert.equal(payload.note.pinned, true);
    assert.equal(typeof payload.note.createdAt, 'string');

    response = await fetch(base + `${API_PREFIX}/state`);
    payload = await response.json();
    assert.equal(payload.notes.length, 1);
    assert.equal(payload.notes[0].id, 'note-http');

    response = await postJson(base, `${API_PREFIX}/notes/delete`, { id: 'note-http' });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, id: 'note-http', deleted: true });

    response = await postJson(base, `${API_PREFIX}/notes/delete`, { id: 'note-http' });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, id: 'note-http', deleted: false });

    response = await fetch(base + `${API_PREFIX}/state`);
    payload = await response.json();
    assert.deepEqual(payload.notes, []);
  });
});

test('rejects non-owner peers before routing', async () => {
  await withApi(GUEST, async base => {
    for (const path of ['/health', '/state', '/notes/save', '/missing']) {
      const response = await fetch(base + API_PREFIX + path);
      assert.equal(response.status, 403, path);
      const payload = await response.json();
      assert.equal(payload.ok, false);
      assert.equal(payload.error.code, 'forbidden');
    }
  });
});

test('enforces methods, routes, content type, same-origin posts and body shape', async () => {
  await withApi(OWNER, async base => {
    let response = await fetch(base + `${API_PREFIX}/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'GET');
    assert.equal((await response.json()).error.code, 'method_not_allowed');

    response = await fetch(base + `${API_PREFIX}/notes/unknown`);
    assert.equal(response.status, 404);
    assert.equal((await response.json()).error.code, 'not_found');

    response = await postJson(
      base,
      `${API_PREFIX}/notes/save`,
      { note: { title: 'blocked' } },
      { Origin: 'https://evil.example' },
    );
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, 'forbidden');

    response = await fetch(base + `${API_PREFIX}/notes/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{"note":{"title":"wrong type"}}',
    });
    assert.equal(response.status, 415);
    assert.equal((await response.json()).error.code, 'unsupported_file');

    response = await fetch(base + `${API_PREFIX}/notes/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{',
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'invalid_request');

    response = await postJson(base, `${API_PREFIX}/notes/save`, { note: [] });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'invalid_note');

    response = await postJson(base, `${API_PREFIX}/notes/save`, { note: { title: '' } });
    assert.equal(response.status, 200);

    response = await postJson(base, `${API_PREFIX}/notes/delete`, { id: 42 });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'invalid_note');
  });
});

test('registers the API route through ctx.effect with the DSH 0.4 WebRoute shape and releases it on dispose', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-notepaper-effect-'));
  const file = join(dir, 'storages', 'notepaper', 'notes.json');
  try {
    let registered = null;
    const effectLabels = [];
    const ctx = {
      effect(fn, label) {
        effectLabels.push(label);
        return fn();
      },
      webServer: {
        register(spec) {
          registered = spec;
          return () => {
            registered = null;
          };
        },
      },
    };
    apply(ctx, { storageFile: file });
    assert.deepEqual(effectLabels, ['notepaper: API']);
    assert.ok(registered, 'the effect callback registers the route');
    assert.deepEqual(Object.keys(registered).sort(), ['auth', 'handler', 'kind', 'path']);
    assert.equal(registered.kind, 'prefix');
    assert.equal(registered.path, API_PREFIX);
    assert.equal(registered.auth, 'required');
    assert.equal(typeof registered.handler, 'function');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('route disposer returned through ctx.effect removes the registration', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-notepaper-dispose-'));
  const file = join(dir, 'storages', 'notepaper', 'notes.json');
  try {
    let routes = 0;
    let dispose = null;
    const ctx = {
      effect(fn) {
        dispose = fn();
        return dispose;
      },
      webServer: {
        register() {
          routes += 1;
          return () => {
            routes -= 1;
          };
        },
      },
    };
    apply(ctx, { storageFile: file });
    assert.equal(routes, 1);
    assert.equal(typeof dispose, 'function');
    dispose();
    assert.equal(routes, 0);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('owner check requires a live peer whose principal kind is owner', async () => {
  const peers = [undefined, null, {}, { principal: {} }, { principal: { kind: 'guest' } }, { principal: { kind: 'Owner' } }];
  for (const peer of peers) {
    await withApi(peer, async base => {
      const response = await fetch(base + `${API_PREFIX}/health`);
      assert.equal(response.status, 403);
      const payload = await response.json();
      assert.equal(payload.ok, false);
      assert.equal(payload.error.code, 'forbidden');
    });
  }
});
