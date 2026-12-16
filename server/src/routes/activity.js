import { Router } from 'express';
import { changeLogRepository } from '../repositories/changeLogRepository.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const DEFAULT_LIMIT = 15;
const DEFAULT_DAYS = 7;

router.get('/recent', requireAuth, (req, res) => {
  const limit = Math.min(Number(req.query.limit) || DEFAULT_LIMIT, 50);
  res.json(changeLogRepository.listRecent({ userId: req.user.id, role: req.user.role, limit }));
});

router.get('/daily', requireAuth, (req, res) => {
  const days = Math.min(Number(req.query.days) || DEFAULT_DAYS, 30);
  res.json(changeLogRepository.countByDay({ userId: req.user.id, role: req.user.role, days }));
});

export default router;
