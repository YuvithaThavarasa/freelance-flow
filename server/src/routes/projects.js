import { Router } from 'express';
import Project from '../models/Project.js';
import Client from '../models/Client.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler, HttpError, pick, isId, assertOwned, cleanEmpty, escapeRegex } from '../utils/helpers.js';

const router = Router();
router.use(protect);

const FIELDS = [
  'client', 'title', 'description', 'status', 'budget', 'startDate', 'deadline', 'scope', 'deliverables', 'milestones',
];

function sanitize(body) {
  const data = cleanEmpty(pick(body, FIELDS), ['client', 'startDate', 'deadline']);
  if (Array.isArray(data.milestones))
    data.milestones = data.milestones
      .filter((m) => m && m.title?.trim())
      .map((m) => ({
        ...(isId(m._id) ? { _id: m._id } : {}),
        title: m.title,
        description: m.description || '',
        dueDate: m.dueDate || null,
        done: !!m.done,
      }));
  for (const k of ['scope', 'deliverables'])
    if (Array.isArray(data[k])) data[k] = data[k].map((s) => String(s).trim()).filter(Boolean);
  return data;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { user: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.client && isId(req.query.client)) filter.client = req.query.client;
    if (req.query.q) filter.title = new RegExp(escapeRegex(req.query.q), 'i');
    res.json(await Project.find(filter).populate('client', 'name company').sort({ createdAt: -1 }).limit(500));
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = sanitize(req.body);
    data.client = await assertOwned(Client, data.client, req.user._id, 'Client');
    res.status(201).json(await Project.create({ ...data, user: req.user._id }));
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Project not found');
    const project = await Project.findOne({ _id: req.params.id, user: req.user._id }).populate('client');
    if (!project) throw new HttpError(404, 'Project not found');
    res.json(project);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Project not found');
    const data = sanitize(req.body);
    if ('client' in data) data.client = await assertOwned(Client, data.client, req.user._id, 'Client');
    const project = await Project.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, data, {
      new: true,
      runValidators: true,
    }).populate('client', 'name company');
    if (!project) throw new HttpError(404, 'Project not found');
    res.json(project);
  })
);

// Toggle a single milestone quickly from the UI
router.patch(
  '/:id/milestones/:mid',
  asyncHandler(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Project not found');
    const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
    const ms = project?.milestones.id(req.params.mid);
    if (!ms) throw new HttpError(404, 'Milestone not found');
    ms.done = !!req.body.done;
    await project.save();
    res.json(project);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Project not found');
    const deleted = await Project.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) throw new HttpError(404, 'Project not found');
    res.json({ message: 'Project deleted' });
  })
);

export default router;
