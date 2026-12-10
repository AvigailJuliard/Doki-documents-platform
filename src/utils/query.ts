import config from 'config';
import { DOCUMENT_SORT_FIELDS, DocumentQuery, DocumentSort } from '../types/document.types';
import { HistoryFilter, OPERATION_TYPES, Pagination } from '../types/history.types';

type RawQuery = Record<string, unknown>;

const asString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;

const asPositiveInteger = (value: unknown): number | undefined => {
  const parsed = Number(asString(value));
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
};

const asAllowedValue = <T extends string>(value: unknown, allowed: readonly T[]): T | undefined =>
  allowed.find((item) => item === value);

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Matches the exact path, or anything inside it: "/a/b" matches "/a/b/c" but not "/a/bc"
export const buildPathPrefixRegex = (pathPrefix: string): RegExp => {
  const normalized = pathPrefix.replace(/\/+$/, '');
  return new RegExp(`^${escapeRegex(normalized)}(/|$)`);
};

const parseSort = (value: unknown): DocumentSort | undefined => {
  const sortBy = asString(value);
  if (!sortBy) return undefined;

  const isDescending = sortBy.startsWith('-');
  const field = asAllowedValue(isDescending ? sortBy.slice(1) : sortBy, DOCUMENT_SORT_FIELDS);

  return field ? { field, direction: isDescending ? -1 : 1 } : undefined;
};

export const parseDocumentQuery = (query: RawQuery): DocumentQuery => ({
  pathPrefix: asString(query.pathPrefix),
  author: asString(query.author),
  sort: parseSort(query.sortBy),
});

export const parseHistoryFilter = (query: RawQuery): HistoryFilter => ({
  pathPrefix: asString(query.pathPrefix),
  user: asString(query.user),
  documentId: asString(query.documentId),
  documentAuthor: asString(query.documentAuthor),
  operationType: asAllowedValue(query.operationType, OPERATION_TYPES),
});

export const parsePagination = (query: RawQuery): Pagination => {
  const defaultPage = config.get<number>('pagination.defaultPage');
  const defaultLimit = config.get<number>('pagination.defaultLimit');
  const maxLimit = config.get<number>('pagination.maxLimit');

  return {
    page: asPositiveInteger(query.page) ?? defaultPage,
    limit: Math.min(asPositiveInteger(query.limit) ?? defaultLimit, maxLimit),
  };
};
