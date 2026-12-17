import { Router } from 'express';
import Client from '../models/Client.js';
import Project from '../models/Project.js';
import Invoice from '../models/Invoice.js';
import Quotation from '../models/Quotation.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler, HttpError, pick, isId, escapeRegex } from '../utils/helpers.js';

const router = Router();
router.use(protect);

const FIELDS = ['name', 'email', 'phone', 'company', 'address', 'notes', 'status'];

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = { user: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(req.query.q), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { company: rx }];
    }
    res.json(await Client.find(filter).sort({ createdAt: -1 }).limit(500));
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const client = await Client.create({ ...pick(req.body, FIELDS), user: req.user._id });
    res.status(201).json(client);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Client not found');
    const client = await Client.findOne({ _id: req.params.id, user: req.user._id });
    if (!client) throw new HttpError(404, 'Client not found');
    const [projects, invoices, quotations] = await Promise.all([
      Project.find({ user: req.user._id, client: client._id }).sort({ createdAt: -1 }),
      Invoice.find({ user: req.user._id, client: client._id }).sort({ createdAt: -1 }),
      Quotation.find({ user: req.user._id, client: client._id }).sort({ createdAt: -1 }),
    ]);
    res.json({ client, projects, invoices, quotations });
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Client not found');
    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      pick(req.body, FIELDS),
      { new: true, runValidators: true }
    );
    if (!client) throw new HttpError(404, 'Client not found');
    res.json(client);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!isId(req.params.id)) throw new HttpError(404, 'Client not found');
    const [p, i, q] = await Promise.all([
      Project.countDocuments({ user: req.user._id, client: req.params.id }),
      Invoice.countDocuments({ user: req.user._id, client: req.params.id }),
      Quotation.countDocuments({ user: req.user._id, client: req.params.id }),
    ]);
    if (p + i + q > 0)
      throw new HttpError(409, 'This client has projects, quotations or invoices. Mark them inactive instead of deleting.');
    const deleted = await Client.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) throw new HttpError(404, 'Client not found');
    res.json({ message: 'Client deleted' });
  })
);

export default router;
