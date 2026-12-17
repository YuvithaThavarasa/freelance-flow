import { Router } from 'express';
import AIGeneration from '../models/AIGeneration.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler, HttpError, isId } from '../utils/helpers.js';
import { generate, KINDS, isDemoMode } from '../services/ai.js';
import { assertQuota, recordUsage, getUsage } from '../services/quota.js';

const router = Router();
router.use(protect);

const MAX = 4000;
const clip = (v, n = MAX) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

router.get('/status', (req, res) => res.json({ demoMode: isDemoMode(), usage: getUsage(req.user) }));

router.get(
  '/history',
  asyncHandler(async (req, res) => {
    const filter = { user: req.user._id };
    if (KINDS.includes(req.query.kind)) filter.kind = req.query.kind;
    res.json(await AIGeneration.find(filter).sort({ createdAt: -1 }).limit(30));
  })
);

router.delete(
  '/history/:id',
  asyncHandler(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Not found');
    await AIGeneration.deleteOne({ _id: req.params.id, user: req.user._id });
    res.json({ message: 'Deleted' });
  })
);

router.post(
  '/:kind',
  asyncHandler(async (req, res) => {
    const { kind } = req.params;
    if (!KINDS.includes(kind)) throw new HttpError(404, 'Unknown AI tool');

    const input =
      kind === 'email'
        ? {
            purpose: clip(req.body.purpose, 200),
            clientName: clip(req.body.clientName, 100),
            tone: clip(req.body.tone, 50),
            details: clip(req.body.details),
          }
        : { text: clip(req.body.text), budget: clip(req.body.budget, 50), deadlineWeeks: Number(req.body.deadlineWeeks) || undefined };

    if (kind === 'email' ? !(input.purpose || input.details) : input.text.length < 10)
      throw new HttpError(400, kind === 'email' ? 'Tell the AI what the email is about' : 'Please describe the project in a bit more detail (at least 10 characters)');

    assertQuota(req.user);
    const { output, demo } = await generate(kind, input, req.user);
    const updated = await recordUsage(req.user._id);
    const record = await AIGeneration.create({ user: req.user._id, kind, input, output, demo });
    res.json({ id: record._id, kind, output, demo, usage: getUsage(updated) });
  })
);

export default router;
