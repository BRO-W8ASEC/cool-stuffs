// A tiny web server. It hands the browser the three things the game needs:
//   index.html, game.js, and the three.js library (which lives in node_modules).
//
// Start it with:   npm start
// Then open:       http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const THREE_BUILD = path.join(ROOT, 'node_modules', 'three', 'build');

// Only these game files can be requested.
const GAME_FILES = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/game.js': 'game.js',
};

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain' });
    return res.end('Method not allowed');
  }

  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    return res.end('Bad request');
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
