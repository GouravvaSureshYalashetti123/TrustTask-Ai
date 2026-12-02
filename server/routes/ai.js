import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { suggestTaskDetails } from '../services/aiService.js';

const router = express.Router();

router.post('/suggest', requireAuth, async (req, res) => {
  const { title = '', rawNotes = '', category = '', urgency = 'flexible', locationName = '' } =
    req.body || {};

  if (!String(title).trim() && !String(rawNotes).trim()) {
    return res.status(400).json({
      error: 'Provide at least a task title or brief notes for AI suggestions',
    });
  }

  const suggestion = await suggestTaskDetails({
    title,
    rawNotes,
    category,
    urgency,
    locationName,
  });

  res.json({ suggestion });
});

export default router;
