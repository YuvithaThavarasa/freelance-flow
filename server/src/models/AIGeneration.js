import mongoose from 'mongoose';

// History of AI outputs so users can revisit them (and so AI usage is auditable).
const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['email', 'description', 'summary', 'timeline', 'proposal'], required: true },
    input: { type: mongoose.Schema.Types.Mixed },
    output: { type: mongoose.Schema.Types.Mixed },
    demo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('AIGeneration', schema);
