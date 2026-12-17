import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 600, default: '' },
  dueDate: Date,
  done: { type: Boolean, default: false },
});

const projectSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    status: {
      type: String,
      enum: ['proposal', 'active', 'on-hold', 'completed', 'cancelled'],
      default: 'proposal',
    },
    budget: { type: Number, min: 0, default: 0 },
    startDate: Date,
    deadline: Date,
    scope: [{ type: String, trim: true, maxlength: 400 }],
    deliverables: [{ type: String, trim: true, maxlength: 400 }],
    milestones: [milestoneSchema],
  },
  { timestamps: true }
);

projectSchema.index({ user: 1, deadline: 1 });

export default mongoose.model('Project', projectSchema);
