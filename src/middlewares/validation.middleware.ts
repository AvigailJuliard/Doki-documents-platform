import { RequestHandler } from 'express';
import { z } from 'zod';
import { BadRequestError } from '../utils/errors';

const requiredText = z.string().trim().min(1);

export const createDocumentSchema = z.strictObject({
  path: requiredText,
  title: requiredText,
  content: z.string(),
});

export const updateDocumentSchema = createDocumentSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, {
    message: 'At least one of path, title or content is required',
  });

export const validateBody =
  (schema: z.ZodType): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map(({ path, message }) => ({
        field: path.join('.') || 'body',
        message,
      }));
      throw new BadRequestError('Invalid request body', details);
    }

    req.body = result.data;
    next();
  };
