// Quotations and invoices share the same shape, so they share one schema factory.
import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true, maxlength: 300 },
    quantity: { type: Number, required: true, min: 0, default: 1 },
    unitPrice: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

export function computeTotals(items = [], taxRate = 0, discount = 0) {
  const subtotal = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const discounted = Math.max(subtotal - (Number(discount) || 0), 0);
  const tax = discounted * ((Number(taxRate) || 0) / 100);
  const round = (n) => Math.round(n * 100) / 100;
  return { subtotal: round(subtotal), taxAmount: round(tax), total: round(discounted + tax) };
}

export function buildDocumentSchema(extraFields, extraStatuses) {
  const schema = new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
      client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
      project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
      number: { type: String, required: true },
      title: { type: String, trim: true, maxlength: 160, default: '' },
      items: {
        type: [itemSchema],
        validate: [(v) => v.length > 0, 'At least one line item is required'],
      },
      taxRate: { type: Number, min: 0, max: 100, default: 0 },
      discount: { type: Number, min: 0, default: 0 },
      subtotal: { type: Number, default: 0 },
      taxAmount: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      notes: { type: String, trim: true, maxlength: 2000, default: '' },
      status: { type: String, enum: extraStatuses, default: 'draft' },
      ...extraFields,
    },
    { timestamps: true }
  );

  schema.pre('validate', function (next) {
    Object.assign(this, computeTotals(this.items, this.taxRate, this.discount));
    next();
  });
  schema.index({ user: 1, number: 1 }, { unique: true });
  return schema;
}
