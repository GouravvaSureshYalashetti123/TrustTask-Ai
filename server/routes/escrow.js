import express from 'express';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const transactions = db.all(
    `SELECT
       e.*,
       t.title AS task_title,
       t.status AS task_status,
       s.name AS sender_name,
       r.name AS receiver_name
     FROM escrow_transactions e
     JOIN tasks t ON t.id = e.task_id
     JOIN users s ON s.id = e.sender_id
     JOIN users r ON r.id = e.receiver_id
     WHERE e.sender_id = ? OR e.receiver_id = ?
     ORDER BY e.created_at DESC, e.id DESC`,
    req.user.id,
    req.user.id
  );

  const heldTotal = transactions
    .filter((t) => t.status === 'held')
    .reduce((sum, t) => sum + t.amount, 0);
  const releasedTotal = transactions
    .filter((t) => t.status === 'released')
    .reduce(
      (sum, t) => sum + (t.receiver_id === req.user.id ? t.net_payout : t.amount),
      0
    );

  res.json({
    transactions,
    summary: {
      wallet_balance: req.user.wallet_balance,
      held_total: Math.round(heldTotal * 100) / 100,
      released_total: Math.round(releasedTotal * 100) / 100,
    },
  });
});

router.post('/:taskId/release', requireAuth, requireRole('sender'), (req, res) => {
  const taskId = Number(req.params.taskId);
  const task = db.get('SELECT * FROM tasks WHERE id = ?', taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  if (task.sender_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the task Sender can release escrow funds' });
  }
  if (!['in_progress', 'submitted'].includes(task.status)) {
    return res.status(400).json({
      error: 'Escrow can only be released for an active or submitted task',
    });
  }

  const escrow = db.get(
    `SELECT * FROM escrow_transactions WHERE task_id = ? AND status = 'held'`,
    taskId
  );
  if (!escrow) {
    return res.status(400).json({ error: 'No held escrow found for this task' });
  }

  db.transaction(() => {
    db.run(
      'UPDATE users SET wallet_balance = ROUND(wallet_balance + ?, 2), completed_count = completed_count + 1 WHERE id = ?',
      escrow.net_payout,
      escrow.receiver_id
    );
    db.run(
      'UPDATE users SET completed_count = completed_count + 1 WHERE id = ?',
      escrow.sender_id
    );
    db.run(
      `UPDATE escrow_transactions SET status = 'released', released_at = datetime('now') WHERE id = ?`,
      escrow.id
    );
    db.run(
      `UPDATE tasks SET status = 'completed', updated_at = datetime('now') WHERE id = ?`,
      taskId
    );
  });

  const updatedEscrow = db.get('SELECT * FROM escrow_transactions WHERE id = ?', escrow.id);
  const updatedTask = db.get('SELECT * FROM tasks WHERE id = ?', taskId);
  res.json({ escrow: updatedEscrow, task: updatedTask });
});

export default router;
