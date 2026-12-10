import { RequestHandler } from 'express';
import { HistoryService } from '../services/history.service';
import { DocumentDetails } from '../types/document.types';
import { OperationType } from '../types/history.types';
import { logger } from '../utils/logger';

export const historyMiddleware =
  (historyService: HistoryService, operationType: OperationType): RequestHandler =>
  (req, res, next) => {
    let responseBody: unknown;
    const sendJson = res.json.bind(res);

    res.json = (body) => {
      responseBody = body;
      return sendJson(body);
    };

    res.on('finish', () => {
      if (res.statusCode < 200 || res.statusCode >= 300) return;

      const { id, path, author } = responseBody as DocumentDetails;
      const operation = {
        user: req.userId as string,
        documentId: id,
        documentPath: path,
        documentAuthor: author,
        operationType,
      };

      historyService.record(operation).catch((error: Error) => {
        logger.error('Failed to record operation', {
          ...operation,
          error: error.message,
          stack: error.stack,
        });
      });
    });

    next();
  };
