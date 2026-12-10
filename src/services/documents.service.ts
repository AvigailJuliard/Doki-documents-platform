import { DocumentsDal } from '../dal/documents.dal';
import {
  CreateDocumentInput,
  DocumentDetails,
  DocumentQuery,
  StoredDocument,
  UpdateDocumentInput,
} from '../types/document.types';
import { NotFoundError } from '../utils/errors';
import { logger } from '../utils/logger';

const toDetails = ({ id, author, path, title }: StoredDocument): DocumentDetails => ({
  id,
  author,
  path,
  title,
});

export class DocumentsService {
  constructor(private readonly documentsDal: DocumentsDal) {}

  async create(input: CreateDocumentInput, userId: string): Promise<DocumentDetails> {
    const now = new Date();
    const document = await this.documentsDal.create({
      ...input,
      author: userId,
      createdAt: now,
      lastUpdatedAt: now.toISOString(),
      lastUpdatedBy: userId,
    });

    logger.info('Document created', { documentId: document.id, path: document.path, userId });
    return toDetails(document);
  }

  async getAll(query: DocumentQuery): Promise<DocumentDetails[]> {
    const documents = await this.documentsDal.find(query);
    logger.debug('Documents listed', { query, count: documents.length });
    return documents.map(toDetails);
  }

  async getById(id: string): Promise<StoredDocument> {
    const document = await this.documentsDal.findById(id);
    if (!document) throw this.notFound(id);

    logger.debug('Document retrieved', { documentId: id });
    return document;
  }

  async update(id: string, input: UpdateDocumentInput, userId: string): Promise<DocumentDetails> {
    const document = await this.documentsDal.update(id, {
      ...input,
      lastUpdatedAt: new Date().toISOString(),
      lastUpdatedBy: userId,
    });
    if (!document) throw this.notFound(id);

    logger.info('Document updated', { documentId: id, fields: Object.keys(input), userId });
    return toDetails(document);
  }

  async delete(id: string, userId: string): Promise<DocumentDetails> {
    const document = await this.documentsDal.delete(id);
    if (!document) throw this.notFound(id);

    logger.info('Document deleted', { documentId: id, userId });
    return toDetails(document);
  }

  private notFound(id: string): NotFoundError {
    return new NotFoundError('Document not found', { documentId: id });
  }
}
