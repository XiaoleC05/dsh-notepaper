// HTTP adapter for the Notepaper API (Node IncomingMessage/ServerResponse).
import { NotepaperError } from './store.js';

export const API_PREFIX = '/notepaper/api';
export const MAX_BODY_BYTES = 256 * 1024;

const ROUTES = new Map([
  ['health', { method: 'GET' }],
  ['state', { method: 'GET' }],
  ['notes/save', { method: 'POST' }],
  ['notes/delete', { method: 'POST' }],
]);

const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function sendJson(res, status, payload) {
  if (res.writableEnded) return;
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  if (!res.headersSent) {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': body.length,
      ...SECURITY_HEADERS,
    });
  }
  res.end(body);
}

function sendError(res, error) {
  const status = Number.isInteger(error.status) ? error.status : 500;
  return sendJson(res, status, {
    ok: false,
    error: {
      code: error.code || 'internal_error',
      message: error.message || 'Error',
    },
  });
}

function requestIsSameOriginPost(req) {
  const origin = req.headers.origin;
  const hostHeader = req.headers.host;
  if (origin !== undefined) {
    if (typeof origin !== 'string' || typeof hostHeader !== 'string' || hostHeader === '') return false;
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      return false;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const expectedHost = hostHeader.trim().toLowerCase();
    const actualHost = parsed.host.toLowerCase();
    if (actualHost !== expectedHost) {
      const defaultPort = parsed.protocol === 'https:' ? '443' : '80';
      const withPort = parsed.port ? actualHost : `${parsed.hostname.toLowerCase()}:${defaultPort}`;
      if (withPort !== expectedHost) return false;
    }
  }
  const site = req.headers['sec-fetch-site'];
  if (site !== undefined) {
    const value = String(site).toLowerCase();
    if (value !== 'same-origin' && value !== 'none') return false;
  }
  return true;
}

function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let overflow = false;
    let total = 0;
    const chunks = [];

    const cleanup = () => {
      req.removeListener('data', onData);
      req.removeListener('end', onEnd);
      req.removeListener('error', onError);
      req.removeListener('aborted', onAborted);
    };
    const fail = error => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const tooLarge = () =>
      new NotepaperError(413, 'too_large', `Request body exceeds ${Math.floor(maxBytes / 1024)} KiB`);
    const onData = chunk => {
      if (settled) return;
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buffer.length;
      if (overflow) return;
      if (total > maxBytes) {
        overflow = true;
        chunks.length = 0;
        return;
      }
      chunks.push(buffer);
    };
    const onEnd = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (overflow) {
        reject(tooLarge());
        return;
      }
      const raw = Buffer.concat(chunks, total);
      if (raw.length === 0) {
        reject(new NotepaperError(400, 'invalid_request', 'Request body is empty'));
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(raw.toString('utf8'));
      } catch {
        reject(new NotepaperError(400, 'invalid_request', 'Request body is not valid JSON'));
        return;
      }
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        reject(new NotepaperError(400, 'invalid_request', 'Request body must be a JSON object'));
        return;
      }
      resolve(parsed);
    };
    const onError = () => fail(new NotepaperError(400, 'invalid_request', 'Failed to read the request body'));
    const onAborted = () => fail(new NotepaperError(400, 'invalid_request', 'The request was aborted'));

    const contentLength = req.headers['content-length'];
    if (contentLength !== undefined) {
      const text = String(contentLength).trim();
      if (!/^\d+$/.test(text)) {
        fail(new NotepaperError(400, 'invalid_request', 'Invalid Content-Length header'));
        return;
      }
      const length = Number(text);
      if (length > maxBytes) {
        settled = true;
        try {
          req.resume();
        } catch {
          /* drain best effort */
        }
        reject(tooLarge());
        return;
      }
      if (length === 0) {
        fail(new NotepaperError(400, 'invalid_request', 'Request body is empty'));
        return;
      }
    }

    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', onError);
    req.on('aborted', onAborted);
  });
}

/**
 * @param {import('./store.js').NotepaperStore} store
 * @param {{ logger?: Pick<Console, 'error'> }} [options]
 */
export function createApiHandler(store, options = {}) {
  if (store === null || store === undefined || typeof store.list !== 'function' || typeof store.save !== 'function' || typeof store.delete !== 'function') {
    throw new TypeError('createApiHandler requires a NotepaperStore');
  }
  const logger = options.logger ?? console;
  const maxBodyBytes = Number.isFinite(options.maxBodyBytes) ? options.maxBodyBytes : MAX_BODY_BYTES;

  return async function notepaperApiHandler(req, res, peer) {
    try {
      if (peer === null || peer === undefined || peer.principal?.kind !== 'owner') {
        return sendError(res, new NotepaperError(403, 'forbidden', 'Only the workspace owner can use Notepaper'));
      }
      let url;
      try {
        url = new URL(req.url || '/', 'http://localhost');
      } catch {
        return sendError(res, new NotepaperError(400, 'invalid_request', 'Malformed request URL'));
      }
      const pathname = url.pathname;
      let routeName = null;
      if (pathname === API_PREFIX || pathname.startsWith(`${API_PREFIX}/`)) {
        const rest = pathname.slice(API_PREFIX.length).replace(/^\/+/, '');
        if (ROUTES.has(rest)) routeName = rest;
      }
      if (routeName === null) {
        return sendError(res, new NotepaperError(404, 'not_found', 'Unknown API endpoint'));
      }
      const route = ROUTES.get(routeName);
      const method = String(req.method || 'GET').toUpperCase();
      if (method !== route.method) {
        if (!res.headersSent) res.setHeader('Allow', route.method);
        return sendError(res, new NotepaperError(405, 'method_not_allowed', `Method ${method} is not allowed; use ${route.method}`));
      }
      if (route.method === 'POST') {
        if (!requestIsSameOriginPost(req)) {
          return sendError(res, new NotepaperError(403, 'forbidden', 'Cross-origin POST requests are not allowed'));
        }
        const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        if (contentType !== 'application/json') {
          return sendError(res, new NotepaperError(415, 'unsupported_file', 'Content-Type must be application/json'));
        }
      }

      switch (routeName) {
        case 'health':
          return sendJson(res, 200, { ok: true, service: 'notepaper', api: 1 });
        case 'state': {
          const notes = await store.list();
          return sendJson(res, 200, { ok: true, version: 1, notes });
        }
        case 'notes/save': {
          const body = await readJsonBody(req, maxBodyBytes);
          if (body.note === null || typeof body.note !== 'object' || Array.isArray(body.note)) {
            return sendError(res, new NotepaperError(400, 'invalid_note', '"note" must be an object'));
          }
          const note = await store.save(body.note);
          return sendJson(res, 200, { ok: true, note });
        }
        case 'notes/delete': {
          const body = await readJsonBody(req, maxBodyBytes);
          if (typeof body.id !== 'string' || body.id === '') {
            return sendError(res, new NotepaperError(400, 'invalid_note', '"id" is required'));
          }
          const result = await store.delete(body.id);
          return sendJson(res, 200, { ok: true, ...result });
        }
        default:
          return sendError(res, new NotepaperError(404, 'not_found', 'Unknown API endpoint'));
      }
    } catch (error) {
      if (res.writableEnded) return;
      if (error instanceof NotepaperError) {
        return sendError(res, error);
      }
      try {
        const log = typeof logger.error === 'function' ? logger.error.bind(logger) : console.error;
        log('[notepaper] Unexpected API error:', error);
      } catch {
        /* logging must never break the response */
      }
      if (res.headersSent) {
        try {
          res.end();
        } catch {
          /* ignore */
        }
        return;
      }
      return sendError(res, new NotepaperError(500, 'internal_error', 'Internal server error'));
    }
  };
}
