import { HistoryDal } from '../dal/history.dal';
import { HistoryFilter, Operation, PaginatedResult, Pagination } from '../types/history.types';
import { logger } from '../utils/logger';

export class HistoryService {
  constructor(private readonly historyDal: HistoryDal) {}

  async record(operation: Omit<Operation, 'timestamp'>): Promise<void> {
    await this.historyDal.create({ ...operation, timestamp: new Date() });
    logger.info('Operation recorded', { ...operation });
  }

  async list(filter: HistoryFilter, pagination: Pagination): Promise<PaginatedResult<Operation>> {
    const [data, totalItems] = await Promise.all([
      this.historyDal.find(filter, pagination),
      this.historyDal.count(filter),
    ]);

    logger.debug('History listed', { filter, ...pagination, totalItems });
    return {
      data,
      ...pagination,
      totalItems,
      totalPages: Math.ceil(totalItems / pagination.limit),
    };
  }

  async clear(userId: string): Promise<number> {
    const deletedCount = await this.historyDal.deleteAll();
    logger.warn('History cleared', { userId, deletedCount });
    return deletedCount;
  }
}
