// A tiny web server. It hands the browser the three things the game needs:
//   index.html, game.js, and the three.js library (which lives in node_modules).
//
// It is ALSO the place published levels live: when a player presses
// "Publish to everyone" in the Level Maker, the level is saved here on the
// server (in published-levels.json), so every player who opens the game
// through this server can see it in the 🌍 Published Levels hub and play it.
//
// Start it with:   npm start
// Then open:       http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const THREE_BUILD = path.join(ROOT, 'node_modules', 'three', 'build');
const LEVELS_FILE = path.join(ROOT, 'published-levels.json');
const MAX_BODY_BYTES = 256 * 1024;   // a published level is small text; refuse anything huge
const MAX_ITEMS_PER_LIST = 400;

// Only these game files can be requested.
const GAME_FILES = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/game.js': 'game.js',
};

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': CONTENT_TYPES['.json'], 'Cache-Control': 'no-cache' });
  res.end(body);
}

// ---------------------------------------------------------------------------
// Published levels: stored in one JSON file next to this script.
// Each entry: { id, name, author, createdAt, plays, deleteCode, draft }
// The deleteCode is a secret only the publisher's browser is told, so only
// they can take their level down again. It is never sent in the level list.
// ---------------------------------------------------------------------------
let publishedLevels = [];
try {
  const raw = fs.readFileSync(LEVELS_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) publishedLevels = parsed.filter((e) => e && typeof e.id === 'string' && e.draft);
} catch { /* no file yet (or unreadable): start with an empty hub */ }

function persistLevels() {
  // Write to a temporary file first, then swap it in, so a crash mid-save
  // can never leave a half-written (broken) levels file behind.
  const tmp = LEVELS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(publishedLevels, null, 1));
  fs.renameSync(tmp, LEVELS_FILE);
}

function publicEntry(entry) {
  return {
    id: entry.id, name: entry.name, author: entry.author,
    createdAt: entry.createdAt, plays: entry.plays || 0, draft: entry.draft,
  };
}

// --- Cleaning up a level a player sends us ---------------------------------
// We never trust what arrives over the network: names are shortened and
// stripped of angle brackets, every number is forced to be a real number,
// and only the known level fields are kept. Anything odd is dropped.
function cleanText(value, maxLength) {
  const text = String(value == null ? '' : value).replace(/[<>\u0000-\u001f\u007f]/g, '').trim();
  return text.slice(0, maxLength);
}
function num(value, fallback) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
function clampNum(value, fallback, min, max) { return Math.min(max, Math.max(min, num(value, fallback))); }
function point(p, fallback) { return { x: num(p && p.x, fallback.x), y: num(p && p.y, fallback.y) }; }

function cleanDraft(input) {
  if (!input || typeof input !== 'object') return null;
  const list = (key, make) => (Array.isArray(input[key]) ? input[key].slice(0, MAX_ITEMS_PER_LIST) : []).map(make).filter(Boolean);
  const castle = Boolean(input.castle);
  const draft = {
    // The published id (set by the server below) becomes the draft id too,
    // so two players publishing copies of a level never share best times.
    id: '',
    name: cleanText(input.name, 40) || 'My Level',
    snowy: Boolean(input.snowy) && !castle,
    castle,
    start: point(input.start, { x: 0, y: 0 }),
    finish: point(input.finish, { x: 80, y: 6 }),
    platforms: list('platforms', (p) => {
      const plat = { x: num(p.x, 0), y: num(p.y, 0), w: clampNum(p.w, 12, 2, 60) };
      if (['ground', 'brick', 'pipe', 'block'].includes(p.kind)) plat.kind = p.kind;
      return plat;
    }),
    anchors: list('anchors', (a) => {
      const anchor = { x: num(a.x, 0), y: num(a.y, 10) };
      if (a.move) anchor.move = { dx: num(a.move.dx, 2), dy: num(a.move.dy, 0), seconds: clampNum(a.move.seconds, 3, 0.8, 10), start: num(a.move.start, 0) };
      return anchor;
    }),
    pads: list('pads', (p) => ({ x: num(p.x, 0), y: num(p.y, 0), w: clampNum(p.w, 9, 3, 30) })),
    boosts: list('boosts', (b) => ({ x: num(b.x, 0), y: num(b.y, 10), vx: num(b.vx, 30), vy: num(b.vy, 12), radius: 2.4 })),
    windZones: list('windZones', (z) => ({ x: num(z.x, 0), y: num(z.y, 12), w: clampNum(z.w, 20, 4, 60), h: clampNum(z.h, 30, 4, 60), forceX: num(z.forceX, 8), forceY: num(z.forceY, 52) })),
    slowZones: list('slowZones', (z) => ({ x: num(z.x, 0), y: num(z.y, 12), w: clampNum(z.w, 26, 4, 60), h: clampNum(z.h, 32, 4, 60), scale: clampNum(z.scale, 0.45, 0.1, 1) })),
    moonZones: list('moonZones', (z) => ({ x: num(z.x, 0), y: num(z.y, 12), w: clampNum(z.w, 30, 4, 60), h: clampNum(z.h, 26, 4, 60), scale: clampNum(z.scale, 0.32, 0.08, 1) })),
    blackHoles: list('blackHoles', (h) => ({ x: num(h.x, 0), y: num(h.y, 12), radius: clampNum(h.radius, 20, 6, 40), core: clampNum(h.core, 2.1, 1, 5), strength: clampNum(h.strength, 120, 20, 300) })),
    coinCaches: list('coinCaches', (c) => ({ x: num(c.x, 0), y: num(c.y, 0), value: clampNum(num(c.value, 25), 25, 0, 999) })),
    walkers: list('walkers', (w) => ({ x: num(w.x, 0), y: num(w.y, 0), range: clampNum(w.range, 6, 1, 30), speed: clampNum(w.speed, 3.2, 0.5, 10), direction: w.direction === 1 ? 1 : -1, value: 5 })),
    coins: list('coins', (c) => ({ x: num(c.x, 0), y: num(c.y, 2), value: 1 })),
    questionBlocks: list('questionBlocks', (b) => ({ x: num(b.x, 0), y: num(b.y, 6), w: 2.3, h: 2.3, value: clampNum(num(b.value, 5), 5, 1, 50) })),
    archers: list('archers', (a) => ({
      x: num(a.x, 0), y: num(a.y, 0), direction: a.direction === 1 ? 1 : -1,
      range: clampNum(a.range, 29, 5, 60), delay: num(a.delay, 1.5),
      interval: clampNum(a.interval, 3.4, 0.8, 10), speed: num(a.speed, 22), aimLead: num(a.aimLead, 0.85),
    })),
    ziplines: list('ziplines', (z) => {
      const start = point(z.start, { x: 0, y: 20 }), end = point(z.end, { x: 40, y: 12 });
      return Math.hypot(end.x - start.x, end.y - start.y) > 4 ? { start, end } : null;
    }),
    portals: list('portals', (p) => {
      const a = point(p.a, { x: 0, y: 10 }), b = point(p.b, { x: 40, y: 12 });
      return Math.hypot(b.x - a.x, b.y - a.y) > 4 ? { a, b, radius: clampNum(p.radius, 2.8, 1.5, 5) } : null;
    }),
  };
  return draft;
}

function validateDraft(draft) {
  if (!draft.anchors.length) return 'A published level needs at least one gold ◆ anchor.';
  // FINISH may be across, uphill or downhill from START — total distance matters.
  if (Math.hypot(draft.finish.x - draft.start.x, draft.finish.y - draft.start.y) < 15) return 'The FINISH gate must be at least 15 spaces away from START (up, down or across).';
  return null;
}

function readJsonBody(req, res, onOk) {
  const chunks = [];
  let size = 0;
  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) { sendJson(res, 413, { error: 'That level is too big to publish.' }); req.destroy(); return; }
    chunks.push(chunk);
  });
  req.on('end', () => {
    try { onOk(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
    catch { sendJson(res, 400, { error: 'The server could not read what was sent.' }); }
  });
  req.on('error', () => { /* client went away mid-send: nothing to do */ });
}

// The level-hub API: GET list, POST publish, POST :id/play, DELETE :id.
function handleLevelsApi(req, res, urlPath) {
  const match = urlPath.match(/^\/api\/levels(?:\/([a-zA-Z0-9]+)(\/play)?)?$/);
  if (!match) { sendJson(res, 404, { error: 'Not found' }); return; }
  const [, id, playSuffix] = match;

  if (req.method === 'GET' && !id) {
    // Newest first, so fresh levels are easy to spot.
    return sendJson(res, 200, { levels: [...publishedLevels].reverse().map(publicEntry) });
  }
  if (req.method === 'POST' && !id) {
    return readJsonBody(req, res, (body) => {
      const draft = cleanDraft(body && body.draft);
      if (!draft) return sendJson(res, 400, { error: 'No level was sent.' });
      const problem = validateDraft(draft);
      if (problem) return sendJson(res, 400, { error: problem });
      const entry = {
        id: 'pub' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
        name: cleanText(body.name, 40) || draft.name,
        author: cleanText(body.author, 24) || 'Anonymous',
        createdAt: new Date().toISOString(),
        plays: 0,
        deleteCode: Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10),
        draft,
      };
      entry.draft.id = entry.id;
      entry.draft.name = entry.name;
      publishedLevels.push(entry);
      try { persistLevels(); } catch { publishedLevels.pop(); return sendJson(res, 500, { error: 'The server could not save the level.' }); }
      // Only the publisher is told the delete code — everyone else can play, not remove.
      return sendJson(res, 201, { level: publicEntry(entry), deleteCode: entry.deleteCode });
    });
  }
  if (req.method === 'POST' && id && playSuffix) {
    const entry = publishedLevels.find((e) => e.id === id);
    if (!entry) return sendJson(res, 404, { error: 'That level is no longer published.' });
    entry.plays = (entry.plays || 0) + 1;
    try { persistLevels(); } catch { /* counting plays is a nice-to-have */ }
    return sendJson(res, 200, { id: entry.id, plays: entry.plays });
  }
  if (req.method === 'DELETE' && id) {
    return readJsonBody(req, res, (body) => {
      const entry = publishedLevels.find((e) => e.id === id);
      if (!entry) return sendJson(res, 404, { error: 'That level is no longer published.' });
      const code = (body && body.deleteCode) || req.headers['x-delete-code'] || '';
      if (!entry.deleteCode || code !== entry.deleteCode) return sendJson(res, 403, { error: 'Only the publisher can unpublish this level.' });
      publishedLevels = publishedLevels.filter((e) => e.id !== id);
      try { persistLevels(); } catch { /* the level is gone from memory either way */ }
      return sendJson(res, 200, { ok: true });
    });
  }
  return sendJson(res, 405, { error: 'Method not allowed' });
}

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    return res.end('Bad request');
  }

  if (urlPath === '/api/levels' || urlPath.startsWith('/api/levels/')) {
    return handleLevelsApi(req, res, urlPath);
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain' });
    return res.end('Method not allowed');
  }

  // three.js is loaded by the browser as "/vendor/three/<file name>"
  let filePath = null;
  if (GAME_FILES[urlPath]) {
    filePath = path.join(ROOT, GAME_FILES[urlPath]);
  } else if (urlPath.startsWith('/vendor/three/')) {
    const name = urlPath.slice('/vendor/three/'.length);
    if (/^[a-zA-Z0-9._-]+$/.test(name)) filePath = path.join(THREE_BUILD, name); // plain file names only
  }

  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      const hint = filePath.startsWith(THREE_BUILD) ? ' (is three.js installed? run: npm install)' : '';
      return res.end('Not found' + hint);
    }
    res.writeHead(200, {
      'Content-Type': CONTENT_TYPES[path.extname(filePath)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

server.listen(PORT, () => {
  console.log('Stickman Swing is running!');
  console.log('Open this address in your browser:  http://localhost:' + PORT);
  console.log('Press Ctrl+C to stop the server.');
});
