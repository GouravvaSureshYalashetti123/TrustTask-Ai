import express from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/index.js';
import { requireAuth, sanitizeUser, signToken } from '../middleware/auth.js';
import { NEIGHBORHOOD_PRESETS } from '../services/geoService.js';

const router = express.Router();

router.get('/neighborhoods', (_req, res) => {
  res.json({ neighborhoods: NEIGHBORHOOD_PRESETS });
});

router.post('/register', (req, res) => {
  const {
    name,
    email,
    password,
    role = 'sender',
    neighborhood = 'Mission District',
    bio = '',
    skills = '',
    lat,
    lng,
  } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (!['sender', 'receiver'].includes(role)) {
    return res.status(400).json({ error: 'Role must be sender or receiver' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = db.get('SELECT id FROM users WHERE email = ?', normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const preset =
    NEIGHBORHOOD_PRESETS.find((n) => n.name === neighborhood) ||
    NEIGHBORHOOD_PRESETS[0];
  const resolvedLat = typeof lat === 'number' ? lat : preset.lat;
  const resolvedLng = typeof lng === 'number' ? lng : preset.lng;
  const passwordHash = bcrypt.hashSync(String(password), 10);

  const result = db.run(
    `INSERT INTO users (name, email, password_hash, role, bio, skills, neighborhood, lat, lng, wallet_balance)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    String(name).trim(),
    normalizedEmail,
    passwordHash,
    role,
    String(bio).trim(),
    String(skills).trim(),
    neighborhood,
    resolvedLat,
    resolvedLng,
    500.0
  );

  const user = db.get('SELECT * FROM users WHERE id = ?', result.lastInsertRowid);
  const token = signToken(user);
  res.status(201).json({ token, user: sanitizeUser(user) });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.get('SELECT * FROM users WHERE email = ?', normalizedEmail);
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = signToken(user);
  res.json({ token, user: sanitizeUser(user) });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.patch('/role', requireAuth, (req, res) => {
  const { role } = req.body || {};
  if (!['sender', 'receiver'].includes(role)) {
    return res.status(400).json({ error: 'Role must be sender or receiver' });
  }
  db.run('UPDATE users SET role = ? WHERE id = ?', role, req.user.id);
  const updated = db.get('SELECT * FROM users WHERE id = ?', req.user.id);
  const token = signToken(updated);
  res.json({ token, user: sanitizeUser(updated) });
});

router.post('/wallet/topup', requireAuth, (req, res) => {
  const amount = Number(req.body?.amount);
  if (!Number.isFinite(amount) || amount < 10 || amount > 5000) {
    return res.status(400).json({ error: 'Top-up amount must be between $10 and $5,000' });
  }
  db.run(
    'UPDATE users SET wallet_balance = ROUND(wallet_balance + ?, 2) WHERE id = ?',
    amount,
    req.user.id
  );
  const updated = db.get('SELECT * FROM users WHERE id = ?', req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

export default router;
