import { isValidObjectId, model, Schema, Types } from 'mongoose';
import { DocumentQuery, NewDocument, StoredDocument } from '../types/document.types';
import { buildPathPrefixRegex } from '../utils/query';

const documentSchema = new Schema<NewDocument>(
  {
    author: { type: String, required: true, index: true },
    path: { type: String, required: true, index: true },
    title: { type: String, required: true },
    content: { type: String, default: '' },
    createdAt: { type: Date, required: true },
    lastUpdatedAt: { type: String, required: true },
    lastUpdatedBy: { type: String, required: true },
  },
  { versionKey: false },
);

const DocumentModel = model<NewDocument>('Document', documentSchema);

type DbDocument = NewDocument & { _id: Types.ObjectId };

const toStoredDocument = ({ _id, ...rest }: DbDocument): StoredDocument => ({
  id: _id.toString(),
  ...rest,
});

export class DocumentsDal {
  async create(document: NewDocument): Promise<StoredDocument> {
    const created = await DocumentModel.create(document);
    return toStoredDocument(created.toObject());
  }

  async find({ pathPrefix, author, sort }: DocumentQuery): Promise<StoredDocument[]> {
    const filter: Record<string, unknown> = {};
    if (pathPrefix) filter.path = buildPathPrefixRegex(pathPrefix);
    if (author) filter.author = author;

    const query = DocumentModel.find(filter);
    if (sort) {
      const field = sort.field === 'id' ? '_id' : sort.field;
      query.sort({ [field]: sort.direction });
    }

    const documents = await query.lean<DbDocument[]>();
    return documents.map(toStoredDocument);
  }

  async findById(id: string): Promise<StoredDocument | null> {
    if (!isValidObjectId(id)) return null;
    const document = await DocumentModel.findById(id).lean<DbDocument>();
    return document ? toStoredDocument(document) : null;
  }

  async update(id: string, changes: Partial<NewDocument>): Promise<StoredDocument | null> {
    if (!isValidObjectId(id)) return null;
    const document = await DocumentModel.findByIdAndUpdate(
      id,
      { $set: changes },
      { returnDocument: 'after', runValidators: true },
    ).lean<DbDocument>();
    return document ? toStoredDocument(document) : null;
  }

  async delete(id: string): Promise<StoredDocument | null> {
    if (!isValidObjectId(id)) return null;
    const document = await DocumentModel.findByIdAndDelete(id).lean<DbDocument>();
    return document ? toStoredDocument(document) : null;
  }
}
