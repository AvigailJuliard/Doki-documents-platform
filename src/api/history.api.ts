import { Router } from 'express';
import { HistoryService } from '../services/history.service';
import { parseHistoryFilter, parsePagination } from '../utils/query';

export const createHistoryRouter = (historyService: HistoryService): Router => {
  const router = Router();

  router.get('/', async (req, res) => {
    const result = await historyService.list(
      parseHistoryFilter(req.query),
      parsePagination(req.query),
    );
    res.status(200).json(result);
  });

  router.delete('/', async (req, res) => {
    const deletedCount = await historyService.clear(req.userId as string);
    res.status(200).json({ message: 'History cleared successfully', deletedCount });
  });

  return router;
};
