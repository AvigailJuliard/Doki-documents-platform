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
}
