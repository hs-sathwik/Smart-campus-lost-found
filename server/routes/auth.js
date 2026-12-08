import { all, get, insert, run, transaction, update } from '../db.js';
import {
  assertStrongPassword, bearerToken, createToken, currentProfile, findToken, hashPassword,
  requireUser, revokeAllForUser, revokeToken, verifyPassword,
} from '../auth.js';
import { HttpError } from '../http.js';
import { sanitizeText } from '../validation.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const failures = new Map(); // email -> { count, since }

export const authRoutes = [
  ['POST', '/api/auth/register', ({ body }) => {
    const email = sanitizeText(body.email, 160).toLowerCase();
    const fullName = sanitizeText(body.full_name, 100);
    if (!EMAIL.test(email)) throw new HttpError(400, 'Enter a valid email address.');
    if (fullName.length < 2) throw new HttpError(400, 'Full name is required.');
    assertStrongPassword(body.password);
    if (get('SELECT id FROM profiles WHERE email = ?', email)) {
      throw new HttpError(409, 'An account with this email already exists.');
    }

    const profile = transaction(() => {
      const created = insert('profiles', {
        email,
        full_name: fullName,
        role: body.role === 'faculty' ? 'faculty' : 'student', // admin is never self-assigned
        department: sanitizeText(body.department, 120),
        campus_id: sanitizeText(body.campus_id, 60),
        phone: sanitizeText(body.phone, 40),
      });
      run('INSERT INTO credentials (user_id, password_hash) VALUES (?,?)', created.id, hashPassword(body.password));
      return created;
    });
    return [201, { token: createToken(profile.id), profile }];
  }],

  ['POST', '/api/auth/login', ({ body }) => {
    const email = sanitizeText(body.email, 160).toLowerCase();
    const recent = failures.get(email);
    if (recent && recent.count >= 10 && Date.now() - recent.since < 15 * 60 * 1000) {
      throw new HttpError(429, 'Too many failed attempts. Try again in 15 minutes.');
    }

    const row = get(
      'SELECT p.id, c.password_hash FROM profiles p JOIN credentials c ON c.user_id = p.id WHERE p.email = ?',
      email
    );
    if (!row || !verifyPassword(String(body.password || ''), row.password_hash)) {
      const fresh = !recent || Date.now() - recent.since >= 15 * 60 * 1000;
      failures.set(email, fresh ? { count: 1, since: Date.now() } : { ...recent, count: recent.count + 1 });
      throw new HttpError(401, 'Invalid email or password.');
    }

    failures.delete(email);
    const profile = get('SELECT * FROM profiles WHERE id = ?', row.id);
    if (!profile.is_active) {
      throw new HttpError(403, 'This account has been suspended by campus administration.');
    }
    return [200, { token: createToken(profile.id), profile }];
  }],

  ['GET', '/api/auth/me', ({ req }) => [200, { profile: currentProfile(req) }]],

  ['POST', '/api/auth/logout', ({ req }) => {
    revokeToken(bearerToken(req));
    return [200, { signedOut: true }];
  }],

  // There is no mail server locally, so the reset link is printed in the server terminal.
  ['POST', '/api/auth/forgot-password', ({ body }) => {
    const user = get('SELECT id, email FROM profiles WHERE email = ?', sanitizeText(body.email, 160).toLowerCase());
    if (user) {
      const appUrl = process.env.APP_URL || 'http://localhost:5173';
      console.log(`\nPassword reset link for ${user.email} (valid 1 hour):\n${appUrl}/auth?mode=reset&token=${createToken(user.id, 'reset')}\n`);
    }
    return [200, { requested: true }];
  }],

  // Accepts either a reset token (from the link) or an existing signed-in session.
  ['POST', '/api/auth/update-password', ({ req, body }) => {
    assertStrongPassword(body.password);
    let userId;
    if (body.reset_token) {
      userId = findToken(body.reset_token, 'reset')?.user_id;
      if (!userId) throw new HttpError(400, 'This reset link is invalid or has expired.');
    } else {
      userId = requireUser(req).id;
    }
    const profile = get('SELECT * FROM profiles WHERE id = ?', userId);
    if (!profile.is_active) throw new HttpError(403, 'This account has been suspended.');

    run('UPDATE credentials SET password_hash = ? WHERE user_id = ?', hashPassword(body.password), userId);
    revokeAllForUser(userId);
    return [200, { token: createToken(userId), profile }];
  }],

  ['PATCH', '/api/profile', ({ req, body }) => {
    const me = requireUser(req);
    const fullName = sanitizeText(body.full_name, 100) || me.full_name;
    if (fullName.length < 2) throw new HttpError(400, 'Full name is required.');
    const profile = update('profiles', me.id, {
      full_name: fullName,
      department: sanitizeText(body.department, 120),
      campus_id: sanitizeText(body.campus_id, 60),
      phone: sanitizeText(body.phone, 40),
    });
    return [200, { profile }];
  }],

  ['GET', '/api/categories', () => [200, { categories: all('SELECT * FROM categories ORDER BY name') }]],
];
