import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/helpers.js';
import { getUsage } from '../services/quota.js';

const router = Router();
router.use(protect);

router.get('/', (req, res) => res.json(getUsage(req.user)));

router.post(
  '/upgrade',
  asyncHandler(async (req, res) => {
    req.user.plan = 'premium';
    req.user.premiumSince = new Date();
    await req.user.save();
    res.json({ user: req.user.toPublic(), usage: getUsage(req.user) });
  })
);

router.post(
  '/downgrade',
  asyncHandler(async (req, res) => {
    req.user.plan = 'free';
    await req.user.save();
    res.json({ user: req.user.toPublic(), usage: getUsage(req.user) });
  })
);

export default router;
