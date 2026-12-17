import User from '../models/User.js';
import { HttpError } from '../utils/helpers.js';

const monthKey = () => new Date().toISOString().slice(0, 7); // UTC, e.g. 2026-12
export const freeLimit = () => Number(process.env.FREE_AI_LIMIT) || 50;

export function getUsage(user) {
  const used = user.aiUsage?.month === monthKey() ? user.aiUsage.count : 0;
  const premium = user.plan === 'premium';
  return {
    plan: user.plan,
    used,
    limit: premium ? null : freeLimit(),
    remaining: premium ? null : Math.max(freeLimit() - used, 0),
  };
}

/** Throws 402 when a free user has used all monthly AI credits. */
export function assertQuota(user) {
  const u = getUsage(user);
  if (u.plan === 'free' && u.remaining <= 0) {
    throw new HttpError(402, `You've used all ${u.limit} free AI generations this month. Upgrade to Premium for unlimited AI.`, {
      code: 'AI_LIMIT',
    });
  }
}

/** Atomically count one successful generation (resets automatically each month). */
export async function recordUsage(userId) {
  const month = monthKey();
  const updated = await User.findOneAndUpdate(
    { _id: userId, 'aiUsage.month': month },
    { $inc: { 'aiUsage.count': 1 } },
    { new: true }
  );
  if (updated) return updated;
  return User.findByIdAndUpdate(userId, { $set: { 'aiUsage.month': month, 'aiUsage.count': 1 } }, { new: true });
}
