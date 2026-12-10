import { describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import {
  createDocumentSchema,
  updateDocumentSchema,
  validateBody,
} from '../../src/middlewares/validation.middleware';
import { BadRequestError } from '../../src/utils/errors';

describe('createDocumentSchema', () => {
  it('accepts a valid document', () => {
    const result = createDocumentSchema.safeParse({ path: '/a', title: 'Title', content: 'Body' });
    expect(result.success).toBe(true);
  });

  it('accepts empty content', () => {
    expect(createDocumentSchema.safeParse({ path: '/a', title: 'T', content: '' }).success).toBe(true);
  });

  it('trims the path and the title', () => {
    const result = createDocumentSchema.parse({ path: ' /a ', title: '  T  ', content: 'x' });
    expect(result).toEqual({ path: '/a', title: 'T', content: 'x' });
  });

  it.each([
    ['a missing path', { title: 'T', content: 'x' }],
    ['a missing title', { path: '/a', content: 'x' }],
    ['a missing content', { path: '/a', title: 'T' }],
    ['a blank title', { path: '/a', title: '   ', content: 'x' }],
    ['a non-string content', { path: '/a', title: 'T', content: 5 }],
    ['an unknown field', { path: '/a', title: 'T', content: 'x', author: 'me' }],
  ])('rejects %s', (_name, body) => {
    expect(createDocumentSchema.safeParse(body).success).toBe(false);
  });
});

describe('updateDocumentSchema', () => {
  it('accepts a partial update', () => {
    expect(updateDocumentSchema.safeParse({ title: 'New title' }).success).toBe(true);
  });

  it('rejects an empty update', () => {
    expect(updateDocumentSchema.safeParse({}).success).toBe(false);
  });

  it('rejects unknown fields', () => {
    expect(updateDocumentSchema.safeParse({ author: 'me' }).success).toBe(false);
  });
});

describe('validateBody', () => {
  const run = (body: unknown) => {
    const req = { body } as Request;
    const next = vi.fn() as unknown as NextFunction;
    const handler = validateBody(createDocumentSchema);
    return { req, next, call: () => handler(req, {} as Response, next) };
  };

  it('calls next and replaces the body with the parsed value', () => {
    const { req, next, call } = run({ path: ' /a ', title: 'T', content: 'x' });
    call();
    expect(next).toHaveBeenCalledOnce();
    expect(req.body).toEqual({ path: '/a', title: 'T', content: 'x' });
  });

  it('throws a BadRequestError and does not call next for an invalid body', () => {
    const { next, call } = run({ path: '/a' });
    expect(call).toThrow(BadRequestError);
    expect(next).not.toHaveBeenCalled();
  });
});
