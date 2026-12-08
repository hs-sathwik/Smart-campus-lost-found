import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { get, run } from './db.js';
import { HttpError } from './http.js';

const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_MS = 60 * 60 * 1000;

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

export function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(scryptSync(password, Buffer.from(salt, 'hex'), 64), Buffer.from(hash, 'hex'));
}

export function assertStrongPassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 200 ||
      !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new HttpError(400, 'Password must be at least 8 characters with letters and numbers.');
  }
}

/** Only the hash of a token is stored, so a copied database cannot be used to sign in. */
export function createToken(userId, kind = 'session') {
  const token = randomBytes(32).toString('hex');
  run('DELETE FROM sessions WHERE expires_at < ?', Date.now());
  run(
    'INSERT INTO sessions (token_hash, user_id, kind, expires_at) VALUES (?,?,?,?)',
    sha256(token), userId, kind, Date.now() + (kind === 'reset' ? RESET_MS : SESSION_MS)
  );
  return token;
}

export function findToken(token, kind = 'session') {
  return get(
    'SELECT user_id FROM sessions WHERE token_hash = ? AND kind = ? AND expires_at > ?',
    sha256(String(token || '')), kind, Date.now()
  );
}

export const revokeToken = (token) => run('DELETE FROM sessions WHERE token_hash = ?', sha256(token));
export const revokeAllForUser = (userId) => run('DELETE FROM sessions WHERE user_id = ?', userId);

export const bearerToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
};

/** Returns the signed-in, active profile or null. */
export function currentProfile(req) {
  const session = findToken(bearerToken(req));
  if (!session) return null;
  const profile = get('SELECT * FROM profiles WHERE id = ?', session.user_id);
  return profile?.is_active ? profile : null;
}

export function requireUser(req) {
  const profile = currentProfile(req);
  if (!profile) throw new HttpError(401, 'Session expired or invalid. Please sign in again.');
  return profile;
}

export function requireAdmin(req) {
  const profile = requireUser(req);
  if (profile.role !== 'admin') throw new HttpError(403, 'Administrator privileges required.');
  return profile;
}
