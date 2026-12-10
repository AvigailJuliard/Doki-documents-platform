import { describe, expect, it } from 'vitest';
import {
  buildPathPrefixRegex,
  parseDocumentQuery,
  parseHistoryFilter,
  parsePagination,
} from '../../src/utils/query';

describe('parsePagination', () => {
  it('uses the configured defaults when nothing is provided', () => {
    expect(parsePagination({})).toEqual({ page: 1, limit: 10 });
  });

  it('reads page and limit from the query', () => {
    expect(parsePagination({ page: '3', limit: '25' })).toEqual({ page: 3, limit: 25 });
  });

  it('caps the limit at the configured maximum', () => {
    expect(parsePagination({ limit: '5000' }).limit).toBe(100);
  });

  it.each(['0', '-2', '1.5', 'abc', '', ' '])('falls back to defaults for invalid value %j', (value) => {
    expect(parsePagination({ page: value, limit: value })).toEqual({ page: 1, limit: 10 });
  });

  it('ignores values that are not strings', () => {
    expect(parsePagination({ page: ['2'], limit: 7 })).toEqual({ page: 1, limit: 10 });
  });
});

describe('buildPathPrefixRegex', () => {
  const matches = (prefix: string, path: string): boolean => buildPathPrefixRegex(prefix).test(path);

  it('matches the exact path', () => {
    expect(matches('/engineering/api', '/engineering/api')).toBe(true);
  });

  it('matches documents nested inside the path', () => {
    expect(matches('/engineering', '/engineering/api/v1')).toBe(true);
  });

  it('does not match a sibling that only shares the same start', () => {
    expect(matches('/a/b', '/a/bc')).toBe(false);
  });

  it('ignores trailing slashes in the prefix', () => {
    expect(matches('/hr/', '/hr/onboarding')).toBe(true);
    expect(matches('/hr///', '/hr')).toBe(true);
  });

  it('treats regex characters in the prefix literally', () => {
    expect(matches('/a.b', '/a.b/c')).toBe(true);
    expect(matches('/a.b', '/axb/c')).toBe(false);
    expect(matches('/(x)+', '/(x)+/y')).toBe(true);
  });
});

describe('parseDocumentQuery', () => {
  it('returns undefined fields for an empty query', () => {
    expect(parseDocumentQuery({})).toEqual({
      pathPrefix: undefined,
      author: undefined,
      sort: undefined,
    });
  });

  it('trims values and ignores empty ones', () => {
    const result = parseDocumentQuery({ pathPrefix: '  /product ', author: '   ' });
    expect(result.pathPrefix).toBe('/product');
    expect(result.author).toBeUndefined();
  });

  it('parses an ascending sort', () => {
    expect(parseDocumentQuery({ sortBy: 'title' }).sort).toEqual({ field: 'title', direction: 1 });
  });

  it('parses a descending sort with a leading dash', () => {
    expect(parseDocumentQuery({ sortBy: '-createdAt' }).sort).toEqual({
      field: 'createdAt',
      direction: -1,
    });
  });

  it('ignores sort fields that are not allowed', () => {
    expect(parseDocumentQuery({ sortBy: 'password' }).sort).toBeUndefined();
    expect(parseDocumentQuery({ sortBy: '-content' }).sort).toBeUndefined();
  });
});

describe('parseHistoryFilter', () => {
  it('passes through the supported filters', () => {
    expect(
      parseHistoryFilter({
        pathPrefix: '/product',
        user: 'user-1',
        documentId: 'abc',
        documentAuthor: 'user-2',
        operationType: 'UPDATE',
      }),
    ).toEqual({
      pathPrefix: '/product',
      user: 'user-1',
      documentId: 'abc',
      documentAuthor: 'user-2',
      operationType: 'UPDATE',
    });
  });

  it.each(['CREATE', 'UPDATE', 'DELETE'])('accepts the operation type %s', (operationType) => {
    expect(parseHistoryFilter({ operationType }).operationType).toBe(operationType);
  });

  it('ignores unknown or lowercase operation types', () => {
    expect(parseHistoryFilter({ operationType: 'create' }).operationType).toBeUndefined();
    expect(parseHistoryFilter({ operationType: 'READ' }).operationType).toBeUndefined();
  });
});
