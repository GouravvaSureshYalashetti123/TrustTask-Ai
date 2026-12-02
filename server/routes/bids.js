import express from 'express';
import { config } from '../config.js';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.post('/tasks/:taskId/bids', requireAuth, requireRole('receiver'), (req, res) => {
  const taskId = Number(req.params.taskId);
  const amount = Number(req.body?.amount);
  const estimatedHours = Number(req.body?.estimated_hours || 2);
  const message = String(req.body?.message || '').trim();

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Bid amount must be greater than $0' });
  }
  if (!message) {
    return res.status(400).json({ error: 'Please include a short pitch with your bid' });
  }

  const task = db.get('SELECT * FROM tasks WHERE id = ?', taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  if (task.status !== 'open') {
    return res.status(400).json({ error: 'This task is no longer accepting bids' });
  }
  if (task.sender_id === req.user.id) {
    return res.status(400).json({ error: 'You cannot bid on your own task' });
  }

  const existing = db.get(
    'SELECT * FROM bids WHERE task_id = ? AND receiver_id = ?',
    taskId,
    req.user.id
  );

  let bidId;
  if (existing) {
    if (existing.status !== 'pending') {
      return res.status(400).json({ error: 'Existing bid cannot be modified' });
    }
    db.run(
      `UPDATE bids SET amount = ?, estimated_hours = ?, message = ?, created_at = datetime('now') WHERE id = ?`,
      amount,
      estimatedHours,
      message,
      existing.id
    );
    bidId = existing.id;
  } else {
    const result = db.run(
      `INSERT INTO bids (task_id, receiver_id, amount, estimated_hours, message)
       VALUES (?, ?, ?, ?, ?)`,
      taskId,
      req.user.id,
      amount,
      estimatedHours,
      message
    );
    bidId = result.lastInsertRowid;
  }

  const bid = db.get(
    `SELECT b.*, u.name AS receiver_name, u.trust_score AS receiver_trust_score, u.completed_count AS receiver_completed_count
     FROM bids b
     JOIN users u ON u.id = b.receiver_id
     WHERE b.id = ?`,
    bidId
  );

  res.status(existing ? 200 : 201).json({ bid });
});

router.post('/bids/:bidId/accept', requireAuth, requireRole('sender'), (req, res) => {
  const bidId = Number(req.params.bidId);
  const bid = db.get('SELECT * FROM bids WHERE id = ?', bidId);
  if (!bid) {
    return res.status(404).json({ error: 'Bid not found' });
  }

  const task = db.get('SELECT * FROM tasks WHERE id = ?', bid.task_id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  if (task.sender_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the task Sender can accept a bid' });
  }
  if (task.status !== 'open' || bid.status !== 'pending') {
    return res.status(400).json({ error: 'Task or bid is no longer open for acceptance' });
  }

  const sender = db.get('SELECT * FROM users WHERE id = ?', req.user.id);
  if (sender.wallet_balance < bid.amount) {
    return res.status(400).json({
      error: `Insufficient wallet balance ($${sender.wallet_balance.toFixed(2)}) to fund $${bid.amount.toFixed(2)} escrow. Please top up your mock wallet first.`,
    });
  }

  const platformFee = Math.round(bid.amount * config.platformFeeRate * 100) / 100;
  const netPayout = Math.round((bid.amount - platformFee) * 100) / 100;
  const referenceCode = `ESC-2026-${Math.floor(1000 + Math.random() * 9000)}`;

  let escrowId;
  db.transaction(() => {
    db.run(
      'UPDATE users SET wallet_balance = ROUND(wallet_balance - ?, 2) WHERE id = ?',
      bid.amount,
      req.user.id
    );
    db.run(`UPDATE bids SET status = 'accepted' WHERE id = ?`, bid.id);
    db.run(
      `UPDATE bids SET status = 'rejected' WHERE task_id = ? AND id != ?`,
      task.id,
      bid.id
    );
    db.run(
      `UPDATE tasks
       SET status = 'assigned',
           assigned_receiver_id = ?,
           agreed_price = ?,
           updated_at = datetime('now')
       WHERE id = ?`,
      bid.receiver_id,
      bid.amount,
      task.id
    );
    escrowId = db.run(
      `INSERT INTO escrow_transactions (task_id, sender_id, receiver_id, amount, platform_fee, net_payout, status, reference_code)
       VALUES (?, ?, ?, ?, ?, ?, 'held', ?)`,
      task.id,
      task.sender_id,
      bid.receiver_id,
      bid.amount,
      platformFee,
      netPayout,
      referenceCode
    ).lastInsertRowid;
  });

  const updatedTask = db.get('SELECT * FROM tasks WHERE id = ?', task.id);
  const escrow = db.get('SELECT * FROM escrow_transactions WHERE id = ?', escrowId);
  const updatedSender = db.get('SELECT wallet_balance FROM users WHERE id = ?', req.user.id);

  res.json({
    task: updatedTask,
    escrow,
    wallet_balance: updatedSender.wallet_balance,
  });
});

export default router;
