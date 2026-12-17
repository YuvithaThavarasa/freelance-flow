import mongoose from 'mongoose';

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    Object.assign(this, extra);
  }
}

/** Copy only whitelisted keys (prevents mass-assignment of user/_id/totals etc). */
export function pick(obj = {}, keys = []) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

export const isId = (v) => mongoose.Types.ObjectId.isValid(v);

/** Turn '' into null/undefined so empty form fields don't break Date / ObjectId casts. */
export function cleanEmpty(obj, keys) {
  for (const k of keys) if (obj[k] === '') obj[k] = null;
  return obj;
}

/** Ensure a referenced document belongs to the current user. */
export async function assertOwned(Model, id, userId, label = 'Record') {
  if (id === null || id === undefined || id === '') return null;
  if (!isId(id)) throw new HttpError(400, `Invalid ${label} id`);
  const doc = await Model.findOne({ _id: id, user: userId }).select('_id');
  if (!doc) throw new HttpError(400, `${label} not found`);
  return doc._id;
}

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
