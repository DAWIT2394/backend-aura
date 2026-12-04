import Admin from '../models/Admin.js';
import asyncHandler, { httpError } from '../utils/asyncHandler.js';
import { signToken } from '../middleware/auth.js';
import { removeImage } from '../utils/storage.js';

/** POST /api/auth/login */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw httpError(400, 'Please enter your email and password');

  const admin = await Admin.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!admin || !(await admin.matchPassword(String(password)))) {
    throw httpError(401, 'Incorrect email or password');
  }

  res.json({ token: signToken(admin._id), admin: admin.toSafeJSON() });
});

/** GET /api/auth/me */
export const me = asyncHandler(async (req, res) => {
  res.json({ admin: req.admin.toSafeJSON() });
});

/** PUT /api/auth/profile — name, email, avatar */
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, avatar } = req.body || {};
  const admin = req.admin;
  const oldAvatarId = admin.avatar?.publicId;

  if (name !== undefined) admin.name = name;
  if (email !== undefined) admin.email = email;
  if (avatar !== undefined) admin.avatar = avatar || { url: '', publicId: '' };
  await admin.save();

  if (oldAvatarId && oldAvatarId !== admin.avatar?.publicId) removeImage(oldAvatarId);
  res.json({ admin: admin.toSafeJSON() });
});

/** PUT /api/auth/password — returns a fresh token */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) throw httpError(400, 'Please fill in both password fields');
  if (String(newPassword).length < 8) throw httpError(400, 'New password must be at least 8 characters');

  const admin = await Admin.findById(req.admin._id).select('+password');
  // 400 (not 401) so the client does not treat this as an expired session.
  if (!(await admin.matchPassword(String(currentPassword)))) {
    throw httpError(400, 'Your current password is incorrect');
  }

  admin.password = String(newPassword);
  await admin.save();
  res.json({ message: 'Password updated', token: signToken(admin._id) });
});
