// Shared REST routes for quotations and invoices.
import { Router } from 'express';
import User from '../models/User.js';
import Client from '../models/Client.js';
import Project from '../models/Project.js';
import Quotation from '../models/Quotation.js';
import Invoice from '../models/Invoice.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler, HttpError, pick, isId, assertOwned, cleanEmpty } from '../utils/helpers.js';

async function nextNumber(userId, kind) {
  const prefix = kind === 'quotation' ? 'QT' : 'INV';
  const user = await User.findByIdAndUpdate(userId, { $inc: { [`counters.${kind}`]: 1 } }, { new: true });
  return `${prefix}-${String(user.counters[kind]).padStart(4, '0')}`;
}

/** Flip "sent" invoices whose due date has passed to "overdue". */
export async function refreshOverdue(userId) {
  await Invoice.updateMany(
    { user: userId, status: 'sent', dueDate: { $lt: new Date() } },
    { $set: { status: 'overdue' } }
  );
}

function sanitizeItems(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter((i) => i && String(i.description || '').trim())
    .map((i) => ({
      description: String(i.description).trim(),
      quantity: Math.max(Number(i.quantity) || 0, 0),
      unitPrice: Math.max(Number(i.unitPrice) || 0, 0),
    }));
}

function buildRouter(kind) {
  const Model = kind === 'quotation' ? Quotation : Invoice;
  const label = kind === 'quotation' ? 'Quotation' : 'Invoice';
  const router = Router();
  router.use(protect);

  const FIELDS = ['client', 'project', 'title', 'items', 'taxRate', 'discount', 'notes', 'status', 'issueDate'].concat(
    kind === 'quotation' ? ['validUntil'] : ['dueDate']
  );
  const DATES = ['project', 'issueDate', kind === 'quotation' ? 'validUntil' : 'dueDate'];

  function sanitize(body) {
    const data = cleanEmpty(pick(body, FIELDS), DATES);
    if ('items' in data) data.items = sanitizeItems(data.items);
    // paidAt is managed by the server; never accept it from the client
    return data;
  }

  const populate = [
    { path: 'client', select: 'name email company address phone' },
    { path: 'project', select: 'title' },
  ];

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      if (kind === 'invoice') await refreshOverdue(req.user._id);
      const filter = { user: req.user._id };
      if (req.query.status) filter.status = req.query.status;
      if (req.query.client && isId(req.query.client)) filter.client = req.query.client;
      res.json(await Model.find(filter).populate(populate).sort({ createdAt: -1 }).limit(500));
    })
  );

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const data = sanitize(req.body);
      if (!data.client) throw new HttpError(400, 'Please select a client');
      if (kind === 'invoice' && !data.dueDate) throw new HttpError(400, 'Due date is required');
      data.client = await assertOwned(Client, data.client, req.user._id, 'Client');
      data.project = await assertOwned(Project, data.project, req.user._id, 'Project');
      if (data.status === 'paid') data.paidAt = new Date();
      const doc = await Model.create({
        ...data,
        user: req.user._id,
        number: await nextNumber(req.user._id, kind),
      });
      res.status(201).json(await doc.populate(populate));
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      if (!isId(req.params.id)) throw new HttpError(404, `${label} not found`);
      if (kind === 'invoice') await refreshOverdue(req.user._id);
      const doc = await Model.findOne({ _id: req.params.id, user: req.user._id }).populate(populate);
      if (!doc) throw new HttpError(404, `${label} not found`);
      res.json(doc);
    })
  );

  router.put(
    '/:id',
    asyncHandler(async (req, res) => {
      if (!isId(req.params.id)) throw new HttpError(404, `${label} not found`);
      const doc = await Model.findOne({ _id: req.params.id, user: req.user._id });
      if (!doc) throw new HttpError(404, `${label} not found`);
      const data = sanitize(req.body);
      if ('client' in data) data.client = await assertOwned(Client, data.client, req.user._id, 'Client');
      if ('project' in data) data.project = await assertOwned(Project, data.project, req.user._id, 'Project');
      if (data.status === 'paid' && doc.status !== 'paid') doc.paidAt = new Date();
      if (data.status && data.status !== 'paid' && kind === 'invoice') doc.paidAt = undefined;
      doc.set(data);
      await doc.save(); // pre-validate hook recalculates totals
      res.json(await doc.populate(populate));
    })
  );

  router.patch(
    '/:id/status',
    asyncHandler(async (req, res) => {
      if (!isId(req.params.id)) throw new HttpError(404, `${label} not found`);
      const doc = await Model.findOne({ _id: req.params.id, user: req.user._id });
      if (!doc) throw new HttpError(404, `${label} not found`);
      const allowed = Model.schema.path('status').enumValues;
      if (!allowed.includes(req.body.status)) throw new HttpError(400, 'Invalid status');
      doc.status = req.body.status;
      if (kind === 'invoice') doc.paidAt = doc.status === 'paid' ? new Date() : undefined;
      await doc.save();
      res.json(await doc.populate(populate));
    })
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      if (!isId(req.params.id)) throw new HttpError(404, `${label} not found`);
      const deleted = await Model.findOneAndDelete({ _id: req.params.id, user: req.user._id });
      if (!deleted) throw new HttpError(404, `${label} not found`);
      res.json({ message: `${label} deleted` });
    })
  );

  if (kind === 'quotation') {
    // Convert an accepted quotation into a draft invoice (due in 14 days by default)
    router.post(
      '/:id/convert',
      asyncHandler(async (req, res) => {
        if (!isId(req.params.id)) throw new HttpError(404, 'Quotation not found');
        const q = await Quotation.findOne({ _id: req.params.id, user: req.user._id });
        if (!q) throw new HttpError(404, 'Quotation not found');
        if (q.invoice) throw new HttpError(409, 'This quotation was already converted to an invoice');
        const due = new Date();
        due.setDate(due.getDate() + 14);
        const invoice = await Invoice.create({
          user: req.user._id,
          client: q.client,
          project: q.project,
          quotation: q._id,
          number: await nextNumber(req.user._id, 'invoice'),
          title: q.title,
          items: q.items,
          taxRate: q.taxRate,
          discount: q.discount,
          notes: q.notes,
          dueDate: due,
          status: 'draft',
        });
        q.invoice = invoice._id;
        q.status = 'accepted';
        await q.save();
        res.status(201).json(invoice);
      })
    );
  }

  return router;
}

export const quotationRouter = buildRouter('quotation');
export const invoiceRouter = buildRouter('invoice');
