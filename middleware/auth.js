import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import asyncHandler, { httpError } from '../utils/asyncHandler.js';

export const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

/** Requires a valid `Authorization: Bearer <token>` header. Sets `req.admin`. */
export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw httpError(401, 'Not authorised — please log in');

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw httpError(401, 'Your session has expired — please log in again');
  }

  const admin = await Admin.findById(decoded.id);
  if (!admin) throw httpError(401, 'Account no longer exists');
  if (admin.changedPasswordAfter(decoded.iat)) {
    throw httpError(401, 'Password was changed — please log in again');
  }

  req.admin = admin;
  next();
});
