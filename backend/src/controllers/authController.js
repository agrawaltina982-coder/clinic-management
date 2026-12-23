import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Patient } from '../models/Patient.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getProfile } from '../services/profileService.js';

const BCRYPT_ROUNDS = 12;

function issueTokens(user) {
  const sub = String(user._id);
  return {
    accessToken: jwt.sign({ sub, role: user.role }, env.jwtAccessSecret, { expiresIn: env.accessExpires }),
    refreshToken: jwt.sign({ sub, type: 'refresh' }, env.jwtRefreshSecret, { expiresIn: env.refreshExpires }),
  };
}

export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password, phone, address, dateOfBirth, gender } = req.body;

  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists', 'EMAIL_TAKEN');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ role: 'patient', email, passwordHash });

  let profile;
  try {
    profile = await Patient.create({ userId: user._id, fullName, phone, address, dateOfBirth, gender });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  res.status(201).json({ ...issueTokens(user), user, profile });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid || !user.isActive) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const profile = await getProfile(user);
  res.json({ ...issueTokens(user), user, profile });
});

export const refresh = asyncHandler(async (req, res) => {
  const invalid = () => new AppError(401, 'Refresh token is invalid or expired', 'INVALID_REFRESH_TOKEN');

  let payload;
  try {
    payload = jwt.verify(req.body.refreshToken, env.jwtRefreshSecret);
  } catch {
    throw invalid();
  }
  if (payload.type !== 'refresh') throw invalid();

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw invalid();

  res.json(issueTokens(user));
});

// Tokens are stateless, so logout is handled by the client discarding them.
export const logout = asyncHandler(async (_req, res) => {
  res.json({ message: 'Logged out. Discard the tokens on the client.' });
});

export const me = asyncHandler(async (req, res) => {
  const profile = await getProfile(req.user);
  res.json({ user: req.user, profile });
});
