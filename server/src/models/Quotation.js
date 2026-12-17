import mongoose from 'mongoose';
import { buildDocumentSchema } from './Document.js';

const schema = buildDocumentSchema(
  {
    validUntil: Date,
    issueDate: { type: Date, default: Date.now },
    invoice: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', default: null },
  },
  ['draft', 'sent', 'accepted', 'rejected']
);

export default mongoose.model('Quotation', schema);
