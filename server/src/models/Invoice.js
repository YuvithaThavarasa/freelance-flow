import mongoose from 'mongoose';
import { buildDocumentSchema } from './Document.js';

const schema = buildDocumentSchema(
  {
    issueDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    paidAt: Date,
    quotation: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation', default: null },
  },
  ['draft', 'sent', 'paid', 'overdue']
);

export default mongoose.model('Invoice', schema);
