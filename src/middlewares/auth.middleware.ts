import config from 'config';
import { RequestHandler } from 'express';
import { UnauthorizedError } from '../utils/errors';

export const authMiddleware: RequestHandler = (req, _res, next) => {
  const headerName = config.get<string>('auth.userIdHeader');
  const userId = req.header(headerName)?.trim();
  if (!userId) {
    throw new UnauthorizedError(`Missing required header: ${headerName}`);
  }

  req.userId = userId;
  next();
};
