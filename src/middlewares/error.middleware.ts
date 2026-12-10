import { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, NotFoundError } from '../utils/errors';
import { logger } from '../utils/logger';

export const notFoundMiddleware: RequestHandler = (req) => {
  throw new NotFoundError(`Route not found: ${req.method} ${req.path}`);
};

const getClientStatus = (error: unknown): number | undefined => {
  const status = (error as { status?: unknown }).status;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : undefined;
};

const CLIENT_MESSAGES: Record<number, string> = {
  400: 'Malformed request',
  413: 'Request body is too large',
  415: 'Unsupported media type',
};

export const errorMiddleware: ErrorRequestHandler = (error, req, res, next) => {
  const isAppError = error instanceof AppError;
  const status = isAppError ? error.statusCode : (getClientStatus(error) ?? 500);

  let message = 'Internal server error';
  if (isAppError) message = error.message;
  else if (status < 500) message = CLIENT_MESSAGES[status] ?? 'Invalid request';

  logger.log(status >= 500 ? 'error' : 'warn', 'Request failed', {
    method: req.method,
    url: req.originalUrl,
    userId: req.userId,
    status,
    params: req.params,
    query: req.query,
    bodyFields: Object.keys(req.body ?? {}),
    errorName: error?.name,
    error: error?.message,
    details: isAppError ? error.details : undefined,
    stack: error?.stack,
  });

  if (res.headersSent) {
    next(error);
    return;
  }

  res.status(status).json({
    status,
    message,
    ...(isAppError && status === 400 ? { details: error.details } : {}),
  });
};
