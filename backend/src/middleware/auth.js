import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

// Verifies the access token and loads the user from the database, so the role
// always reflects the current record and deactivated accounts lose access at once.
export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required', 'AUTH_REQUIRED');
    }
    const payload = jwt.verify(header.slice(7), env.jwtAccessSecret);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new AppError(401, 'Account is inactive or no longer exists', 'ACCOUNT_INACTIVE');
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}
