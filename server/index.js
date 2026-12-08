import { createReadStream, existsSync, statSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { ROOT, UPLOAD_DIR } from './db.js';
import { requireUser } from './auth.js';
import { HttpError, readBody, readJson, sendJson } from './http.js';
import { authRoutes } from './routes/auth.js';
import { itemRoutes } from './routes/items.js';
import { activityRoutes } from './routes/activity.js';
import { adminRoutes } from './routes/admin.js';

const PORT = Number(process.env.PORT) || 4000;
const HOST = process.env.HOST || '127.0.0.1';
const DIST = path.join(ROOT, 'dist');

const routes = [
  ['GET', '/api/health', () => [200, { status: 'ok', service: 'smart-campus-lost-found-api' }]],
  ...authRoutes, ...itemRoutes, ...activityRoutes, ...adminRoutes,
].map(([method, pattern, handler]) => ({
  method, handler, regex: new RegExp(`^${pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`),
}));

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
};

// The file type is decided by the file's first bytes, not by what the browser claims.
function imageExtension(buf) {
  if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (/^GIF8[79]a/.test(buf.subarray(0, 6).toString('latin1'))) return 'gif';
  return null;
}

async function handleUpload(req, res) {
  requireUser(req);
  const buf = await readBody(req, 5 * 1024 * 1024);
  const ext = imageExtension(buf);
  if (!ext) throw new HttpError(400, 'Only JPG, PNG, WebP or GIF images are allowed.');
  const name = `${randomUUID()}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  sendJson(res, 201, { url: `/uploads/${name}` });
}

function serveFile(res, root, relative) {
  const file = path.join(root, relative);
  if (!file.startsWith(root + path.sep) || !existsSync(file) || !statSync(file).isFile()) return false;
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
  });
  createReadStream(file).pipe(res);
  return true;
}

export const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === '/api/uploads' && req.method === 'POST') return await handleUpload(req, res);

    if (pathname.startsWith('/api/')) {
      const matching = routes.filter((r) => r.regex.test(pathname));
      const route = matching.find((r) => r.method === req.method);
      if (!route) throw new HttpError(matching.length ? 405 : 404, matching.length ? 'Method not allowed.' : 'Not found.');
      const body = ['POST', 'PATCH'].includes(req.method) ? await readJson(req) : {};
      const [status, payload] = route.handler({
        req, body,
        params: { ...pathname.match(route.regex).groups },
        query: Object.fromEntries(url.searchParams),
      });
      return sendJson(res, status, payload);
    }

    if (pathname.startsWith('/uploads/')) {
      if (serveFile(res, UPLOAD_DIR, pathname.slice('/uploads/'.length))) return undefined;
      throw new HttpError(404, 'Not found.');
    }

    // Production: serve the built React app, falling back to index.html for client routes.
    if (serveFile(res, DIST, pathname) || serveFile(res, DIST, 'index.html')) return undefined;
    throw new HttpError(404, 'Frontend not built. Run "npm run build", or use "npm run dev".');
  } catch (err) {
    if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message, ...err.extra });
    if (/constraint failed/i.test(err.message)) return sendJson(res, 400, { error: 'Invalid or incomplete data.' });
    console.error(err);
    return sendJson(res, 500, { error: 'Something went wrong on the server.' });
  }
});

server.listen(PORT, HOST, () => console.log(`API server running at http://${HOST}:${PORT}`));
