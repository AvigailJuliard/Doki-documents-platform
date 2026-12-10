export const OPERATION_TYPES = ['CREATE', 'UPDATE', 'DELETE'] as const;

export type OperationType = (typeof OPERATION_TYPES)[number];

export interface Operation {
  user: string;
  documentId: string;
  documentPath: string;
  documentAuthor: string;
  timestamp: Date;
  operationType: OperationType;
}

export interface HistoryFilter {
  pathPrefix?: string;
  user?: string;
  documentId?: string;
  documentAuthor?: string;
  operationType?: OperationType;
}

export interface Pagination {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> extends Pagination {
  data: T[];
  totalItems: number;
  totalPages: number;
}
