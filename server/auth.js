'use strict';

/* Sessions serveur : le code admin n'est plus envoyé au navigateur.
   Le cookie ne contient qu'un jeton aléatoire ; la base garde son empreinte. */

const crypto = require('node:crypto');
const data = require('./db');

const COOKIE_NAME = 'yt_session';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const secureCookie = req => process.env.COOKIE_SECURE === '1' || req.secure === true;

function hashPin(pin, salt) {
  return crypto.scryptSync(String(pin), Buffer.from(salt, 'hex'), 64).toString('hex');
}

function setPin(pin) {
  const value = String(pin == null ? '' : pin).trim();
  if (value.length < 4 || value.length > 16 || /\s/.test(value)) {
    throw new Error('Le code doit faire 4 à 16 caractères, sans espace.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  data.saveAdminRow(salt, hashPin(value, salt));
}

function verifyPin(pin) {
  const row = data.getAdminRow();
  if (!row) return false;
  const saved = Buffer.from(row.hash, 'hex');
  const given = Buffer.from(hashPin(pin, row.salt), 'hex');
  return saved.length === given.length && crypto.timingSafeEqual(saved, given);
}

function ensureAdmin() {
  if (data.getAdminRow()) return;
  const pin = process.env.YT_ADMIN_PIN || '2727';
  setPin(pin);
  if (pin === '2727') {
    console.warn('[auth] code admin par défaut « 2727 » — change-le avec : npm run admin:password');
  }
}

/* ---------- sessions ---------- */

function readToken(req) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === COOKIE_NAME) {
      try { return decodeURIComponent(part.slice(i + 1).trim()); }
      catch (err) { return ''; }
    }
  }
  return '';
}

const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');

function currentSession(req) {
  const token = readToken(req);
  if (!token || token.length < 20) return null;
  const row = data.db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(hashToken(token));
  if (!row || Number(row.expires_at) < Date.now()) return null;
  return row;
}

function createSession(req, res) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  data.db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
  data.db.prepare('INSERT INTO sessions(token_hash,created_at,expires_at) VALUES(?,?,?)')
    .run(hashToken(token), now, now + SESSION_MS);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookie(req),
    maxAge: SESSION_MS,
    path: '/'
  });
  return token;
}

function destroySession(req, res) {
  const token = readToken(req);
  if (token) data.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookie(req),
    path: '/'
  });
}

function requireAuth(req, res, next) {
  if (!currentSession(req)) return res.status(401).json({ error: 'Connexion requise.' });
  next();
}

module.exports = {
  COOKIE_NAME, SESSION_MS, setPin, verifyPin, ensureAdmin,
  currentSession, createSession, destroySession, requireAuth
};
