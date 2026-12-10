import { model, Schema } from 'mongoose';
import { HistoryFilter, OPERATION_TYPES, Operation, Pagination } from '../types/history.types';
import { buildPathPrefixRegex } from '../utils/query';

const operationSchema = new Schema<Operation>(
  {
    user: { type: String, required: true },
    documentId: { type: String, required: true, index: true },
    documentPath: { type: String, required: true },
    documentAuthor: { type: String, required: true },
    timestamp: { type: Date, required: true, index: true },
    operationType: { type: String, required: true, enum: OPERATION_TYPES },
  },
  { versionKey: false },
);

const OperationModel = model<Operation>('Operation', operationSchema, 'history');

const buildFilter = ({ pathPrefix, ...fields }: HistoryFilter): Record<string, unknown> => {
  const filter: Record<string, unknown> = Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined),
  );
  if (pathPrefix) filter.documentPath = buildPathPrefixRegex(pathPrefix);
  return filter;
};

export class HistoryDal {
  async create(operation: Operation): Promise<void> {
    await OperationModel.create(operation);
  }

  async find(historyFilter: HistoryFilter, { page, limit }: Pagination): Promise<Operation[]> {
    return OperationModel.find(buildFilter(historyFilter))
      .select('-_id')
      .sort({ timestamp: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<Operation[]>();
  }

  async count(historyFilter: HistoryFilter): Promise<number> {
    return OperationModel.countDocuments(buildFilter(historyFilter));
  }

  async deleteAll(): Promise<number> {
    const { deletedCount } = await OperationModel.deleteMany({});
    return deletedCount;
  }
}
