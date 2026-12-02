import express from 'express';
import { db } from '../db/index.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { haversineKm } from '../services/geoService.js';
import { rankBidsForTask } from '../services/aiService.js';

const router = express.Router();

const TASK_SELECT = `
  SELECT
    t.*,
    s.name AS sender_name,
    s.trust_score AS sender_trust_score,
    s.verified AS sender_verified,
    s.neighborhood AS sender_neighborhood,
    r.name AS receiver_name,
    r.trust_score AS receiver_trust_score,
    (SELECT COUNT(*) FROM bids b WHERE b.task_id = t.id AND b.status = 'pending') AS bid_count,
    (SELECT status FROM escrow_transactions e WHERE e.task_id = t.id ORDER BY e.id DESC LIMIT 1) AS escrow_status
  FROM tasks t
  JOIN users s ON s.id = t.sender_id
  LEFT JOIN users r ON r.id = t.assigned_receiver_id
`;

router.get('/', optionalAuth, (req, res) => {
  const {
    status,
    category,
    urgency,
    search,
    mine,
    lat,
    lng,
    radiusKm,
  } = req.query;

  const conditions = [];
  const params = [];

  if (status && status !== 'all') {
    conditions.push('t.status = ?');
    params.push(status);
  }
  if (category && category !== 'all') {
    conditions.push('t.category = ?');
    params.push(category);
  }
  if (urgency && urgency !== 'all') {
    conditions.push('t.urgency = ?');
    params.push(urgency);
  }
  if (search && String(search).trim()) {
    const q = `%${String(search).trim()}%`;
    conditions.push('(t.title LIKE ? OR t.description LIKE ? OR t.location_name LIKE ?)');
    params.push(q, q, q);
  }
  if (mine === 'posted' && req.user) {
    conditions.push('t.sender_id = ?');
    params.push(req.user.id);
  } else if (mine === 'assigned' && req.user) {
    conditions.push(
      '(t.assigned_receiver_id = ? OR EXISTS (SELECT 1 FROM bids b WHERE b.task_id = t.id AND b.receiver_id = ?))'
    );
    params.push(req.user.id, req.user.id);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `${TASK_SELECT} ${whereClause} ORDER BY t.created_at DESC, t.id DESC`;
  let tasks = db.all(sql, ...params);

  const refLat = lat !== undefined ? Number(lat) : req.user?.lat ?? 37.7749;
  const refLng = lng !== undefined ? Number(lng) : req.user?.lng ?? -122.4194;
  const maxRadius = radiusKm !== undefined && radiusKm !== '' ? Number(radiusKm) : null;

  tasks = tasks.map((task) => ({
    ...task,
    distance_km: haversineKm(refLat, refLng, task.lat, task.lng),
  }));

  if (maxRadius !== null && Number.isFinite(maxRadius)) {
    tasks = tasks.filter(
      (t) => t.distance_km === null || t.distance_km <= maxRadius
    );
  }

  res.json({ tasks });
});

router.get('/:id', optionalAuth, (req, res) => {
  const taskId = Number(req.params.id);
  const task = db.get(`${TASK_SELECT} WHERE t.id = ?`, taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const rawBids = db.all(
    `SELECT
       b.*,
       u.name AS receiver_name,
       u.trust_score AS receiver_trust_score,
       u.completed_count AS receiver_completed_count,
       u.skills AS receiver_skills,
       u.neighborhood AS receiver_neighborhood,
       u.verified AS receiver_verified
     FROM bids b
     JOIN users u ON u.id = b.receiver_id
     WHERE b.task_id = ?
     ORDER BY CASE WHEN b.status = 'accepted' THEN 0 ELSE 1 END, b.created_at DESC`,
    taskId
  );

  const bids = rankBidsForTask(task, rawBids);

  const escrow = db.get(
    'SELECT * FROM escrow_transactions WHERE task_id = ? ORDER BY id DESC LIMIT 1',
    taskId
  );

  const messages = db.all(
    `SELECT m.*, u.name AS user_name, u.role AS user_role
     FROM task_messages m
     JOIN users u ON u.id = m.user_id
     WHERE m.task_id = ?
     ORDER BY m.created_at ASC, m.id ASC`,
    taskId
  );

  const reviews = db.all(
    `SELECT rv.*, u.name AS reviewer_name
     FROM reviews rv
     JOIN users u ON u.id = rv.reviewer_id
     WHERE rv.task_id = ?`,
    taskId
  );

  res.json({
    task: {
      ...task,
      distance_km: haversineKm(
        req.user?.lat ?? 37.7749,
        req.user?.lng ?? -122.4194,
        task.lat,
        task.lng
      ),
    },
    bids,
    escrow,
    messages,
    reviews,
  });
});

router.post('/', requireAuth, requireRole('sender'), (req, res) => {
  const {
    title,
    description,
    category = 'Home & Repair',
    budget_min,
    budget_max,
    urgency = 'flexible',
    location_name,
    lat,
    lng,
    ai_summary = '',
    ai_suggested_price = null,
  } = req.body || {};

  if (!title || !description || !location_name) {
    return res.status(400).json({
      error: 'Title, description, and location are required',
    });
  }

  const minVal = Number(budget_min);
  const maxVal = Number(budget_max);
  if (!Number.isFinite(minVal) || !Number.isFinite(maxVal) || minVal <= 0 || maxVal < minVal) {
    return res.status(400).json({
      error: 'Please enter a valid budget range (min > 0 and max >= min)',
    });
  }

  const resolvedLat = Number.isFinite(Number(lat)) ? Number(lat) : req.user.lat;
  const resolvedLng = Number.isFinite(Number(lng)) ? Number(lng) : req.user.lng;

  const result = db.run(
    `INSERT INTO tasks (sender_id, title, description, category, budget_min, budget_max, urgency, location_name, lat, lng, ai_summary, ai_suggested_price)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    req.user.id,
    String(title).trim(),
    String(description).trim(),
    category,
    minVal,
    maxVal,
    urgency,
    String(location_name).trim(),
    resolvedLat,
    resolvedLng,
    ai_summary,
    ai_suggested_price ? Number(ai_suggested_price) : null
  );

  const created = db.get(`${TASK_SELECT} WHERE t.id = ?`, result.lastInsertRowid);
  res.status(201).json({ task: created });
});

router.patch('/:id/status', requireAuth, (req, res) => {
  const taskId = Number(req.params.id);
  const { status, completion_note = '' } = req.body || {};

  const task = db.get('SELECT * FROM tasks WHERE id = ?', taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const isSender = task.sender_id === req.user.id;
  const isReceiver = task.assigned_receiver_id === req.user.id;

  if (!isSender && !isReceiver) {
    return res.status(403).json({ error: 'You are not authorized to update this task' });
  }

  if (status === 'in_progress') {
    if (!isReceiver || task.status !== 'assigned') {
      return res.status(400).json({
        error: 'Only the assigned Receiver can start an assigned task',
      });
    }
    db.run(
      `UPDATE tasks SET status = 'in_progress', updated_at = datetime('now') WHERE id = ?`,
      taskId
    );
  } else if (status === 'submitted') {
    if (!isReceiver || !['assigned', 'in_progress'].includes(task.status)) {
      return res.status(400).json({
        error: 'Only the assigned Receiver can submit an active task for approval',
      });
    }
    db.run(
      `UPDATE tasks SET status = 'submitted', completion_note = ?, updated_at = datetime('now') WHERE id = ?`,
      String(completion_note).trim(),
      taskId
    );
  } else if (status === 'cancelled') {
    if (!isSender || !['open', 'assigned'].includes(task.status)) {
      return res.status(400).json({
        error: 'Only the Sender can cancel an open or unstarted task',
      });
    }
    db.transaction(() => {
      const escrow = db.get(
        `SELECT * FROM escrow_transactions WHERE task_id = ? AND status = 'held'`,
        taskId
      );
      if (escrow) {
        db.run(
          'UPDATE users SET wallet_balance = ROUND(wallet_balance + ?, 2) WHERE id = ?',
          escrow.amount,
          task.sender_id
        );
        db.run(
          `UPDATE escrow_transactions SET status = 'refunded', released_at = datetime('now') WHERE id = ?`,
          escrow.id
        );
      }
      db.run(
        `UPDATE bids SET status = 'rejected' WHERE task_id = ? AND status = 'pending'`,
        taskId
      );
      db.run(
        `UPDATE tasks SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?`,
        taskId
      );
    });
  } else if (status === 'disputed') {
    if (!isSender || !['in_progress', 'submitted'].includes(task.status)) {
      return res.status(400).json({
        error: 'Disputes can only be opened on active or submitted tasks by the Sender',
      });
    }
    db.transaction(() => {
      db.run(
        `UPDATE escrow_transactions SET status = 'disputed' WHERE task_id = ? AND status = 'held'`,
        taskId
      );
      db.run(
        `UPDATE tasks SET status = 'disputed', updated_at = datetime('now') WHERE id = ?`,
        taskId
      );
    });
  } else {
    return res.status(400).json({ error: 'Unsupported status transition' });
  }

  const updated = db.get(`${TASK_SELECT} WHERE t.id = ?`, taskId);
  res.json({ task: updated });
});

router.post('/:id/messages', requireAuth, (req, res) => {
  const taskId = Number(req.params.id);
  const body = String(req.body?.body || '').trim();
  if (!body) {
    return res.status(400).json({ error: 'Message cannot be empty' });
  }

  const task = db.get('SELECT * FROM tasks WHERE id = ?', taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const result = db.run(
    'INSERT INTO task_messages (task_id, user_id, body) VALUES (?, ?, ?)',
    taskId,
    req.user.id,
    body
  );

  const message = db.get(
    `SELECT m.*, u.name AS user_name, u.role AS user_role
     FROM task_messages m
     JOIN users u ON u.id = m.user_id
     WHERE m.id = ?`,
    result.lastInsertRowid
  );
  res.status(201).json({ message });
});

router.post('/:id/review', requireAuth, (req, res) => {
  const taskId = Number(req.params.id);
  const rating = Number(req.body?.rating);
  const comment = String(req.body?.comment || '').trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be an integer from 1 to 5' });
  }

  const task = db.get('SELECT * FROM tasks WHERE id = ?', taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  if (task.status !== 'completed') {
    return res.status(400).json({ error: 'Reviews can only be submitted after task completion' });
  }

  let revieweeId = null;
  if (req.user.id === task.sender_id) {
    revieweeId = task.assigned_receiver_id;
  } else if (req.user.id === task.assigned_receiver_id) {
    revieweeId = task.sender_id;
  } else {
    return res.status(403).json({ error: 'Only task participants can submit a review' });
  }

  const existing = db.get(
    'SELECT id FROM reviews WHERE task_id = ? AND reviewer_id = ?',
    taskId,
    req.user.id
  );
  if (existing) {
    return res.status(409).json({ error: 'You have already reviewed this task' });
  }

  db.transaction(() => {
    db.run(
      'INSERT INTO reviews (task_id, reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
      taskId,
      req.user.id,
      revieweeId,
      rating,
      comment
    );
    const avgRow = db.get(
      'SELECT AVG(rating) AS avg_rating FROM reviews WHERE reviewee_id = ?',
      revieweeId
    );
    if (avgRow?.avg_rating) {
      db.run(
        'UPDATE users SET trust_score = ROUND(?, 2) WHERE id = ?',
        avgRow.avg_rating,
        revieweeId
      );
    }
  });

  const reviews = db.all(
    `SELECT rv.*, u.name AS reviewer_name
     FROM reviews rv
     JOIN users u ON u.id = rv.reviewer_id
     WHERE rv.task_id = ?`,
    taskId
  );
  res.status(201).json({ reviews });
});

export default router;
