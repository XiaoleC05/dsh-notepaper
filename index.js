// Notepaper — DSH Host half.
//
// Mounts the notes API and keeps every note in a small JSON file under
// <DSH_HOME>/storages/notepaper/notes.json. The browser half is client.js.
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createApiHandler, API_PREFIX } from './src/host/http.js';
import { NotepaperStore } from './src/host/store.js';

export const name = 'notepaper';
export const inject = ['webServer'];

function pickString(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

/**
 * @param {object} ctx - Cordis host context.
 * @param {{ dshHome?: string, storageFile?: string }} [config]
 */
export function apply(ctx, config = {}) {
  const cfg = config !== null && typeof config === 'object' ? config : {};
  const dshHome = pickString(cfg.dshHome) || pickString(process.env.DSH_HOME) || join(homedir(), '.dsh');
  const storageFile = pickString(cfg.storageFile) || join(dshHome, 'storages', 'notepaper', 'notes.json');

  const store = new NotepaperStore(storageFile);
  const handler = createApiHandler(store, { logger: console });
  const webServer = ctx?.webServer;
  if (webServer === null || webServer === undefined || typeof webServer.register !== 'function') {
    console.warn('[notepaper] webServer is unavailable; the notes API was not mounted');
    return;
  }

  const register = () =>
    webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      auth: 'required',
      handler,
    });

  if (typeof ctx.effect === 'function') {
    ctx.effect(register, 'notepaper: API');
  } else {
    register();
  }
}
