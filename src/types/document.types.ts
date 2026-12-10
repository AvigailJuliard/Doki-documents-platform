export interface DocumentDetails {
  id: string;
  author: string;
  path: string;
  title: string;
}

export interface StoredDocument extends DocumentDetails {
  content: string;
  createdAt: Date;
  lastUpdatedAt: string;
  lastUpdatedBy: string;
}

export type NewDocument = Omit<StoredDocument, 'id'>;

export interface CreateDocumentInput {
  path: string;
  title: string;
  content: string;
}

export type UpdateDocumentInput = Partial<CreateDocumentInput>;

export const DOCUMENT_SORT_FIELDS = [
  'id',
  'author',
  'path',
  'title',
  'createdAt',
  'lastUpdatedAt',
  'lastUpdatedBy',
] as const;

export type DocumentSortField = (typeof DOCUMENT_SORT_FIELDS)[number];

export interface DocumentSort {
  field: DocumentSortField;
  direction: 1 | -1;
}

export interface DocumentQuery {
  pathPrefix?: string;
  author?: string;
  sort?: DocumentSort;
}
