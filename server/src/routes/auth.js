import { Router } from 'express';
import User from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';
import { asyncHandler, HttpError, pick } from '../utils/helpers.js';

const router = Router();
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, profession } = req.body;
    if (!name?.trim() || !emailRe.test(email || '')) throw new HttpError(400, 'Valid name and email are required');
    if (!password || password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters');
    if (await User.findOne({ email: email.toLowerCase() })) throw new HttpError(409, 'Email is already registered');
    const user = await User.create({ name, email, password, profession });
    res.status(201).json({ token: signToken(user._id), user: user.toPublic() });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password || ''))) throw new HttpError(401, 'Invalid email or password');
    res.json({ token: signToken(user._id), user: user.toPublic() });
  })
);

router.get('/me', protect, (req, res) => res.json({ user: req.user.toPublic() }));

router.put(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    Object.assign(req.user, pick(req.body, ['name', 'profession', 'businessName', 'phone', 'address', 'currency']));
    await req.user.save();
    res.json({ user: req.user.toPublic() });
  })
);

router.put(
  '/password',
  protect,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) throw new HttpError(400, 'New password must be at least 8 characters');
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.matchPassword(currentPassword || ''))) throw new HttpError(400, 'Current password is incorrect');
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated' });
  })
);

export default router;
