import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    profession: { type: String, trim: true, maxlength: 80, default: '' },
    businessName: { type: String, trim: true, maxlength: 120, default: '' },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    address: { type: String, trim: true, maxlength: 300, default: '' },
    currency: { type: String, default: 'LKR', maxlength: 5 },    plan: { type: String, enum: ['free', 'premium'], default: 'free' },
    premiumSince: Date,
    // AI usage for the current calendar month (UTC), used for the free-plan quota
    aiUsage: {
      month: { type: String, default: '' }, // e.g. 2026-12
      count: { type: Number, default: 0 },
    },
    // Per-user sequential numbering for quotations / invoices
    counters: {
      quotation: { type: Number, default: 0 },
      invoice: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    profession: this.profession,
    businessName: this.businessName,
    phone: this.phone,
    address: this.address,
    currency: this.currency,
    plan: this.plan,
    premiumSince: this.premiumSince,
  };
};

export default mongoose.model('User', userSchema);
