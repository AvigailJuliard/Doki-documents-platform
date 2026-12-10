import config from 'config';
import express, { Express } from 'express';
import { createDocumentsRouter } from './api/documents.api';
import { createHistoryRouter } from './api/history.api';
import { DocumentsDal } from './dal/documents.dal';
import { HistoryDal } from './dal/history.dal';
import { authMiddleware } from './middlewares/auth.middleware';
import { errorMiddleware, notFoundMiddleware } from './middlewares/error.middleware';
import { DocumentsService } from './services/documents.service';
import { HistoryService } from './services/history.service';
import { PdfService } from './services/pdf.service';
import { logger } from './utils/logger';

export const createApp = (): Express => {
  const documentsService = new DocumentsService(new DocumentsDal());
  const historyService = new HistoryService(new HistoryDal());
  const pdfService = new PdfService();

  const app = express();

  app.use((req, res, next) => {
    const startedAt = Date.now();
    res.on('finish', () => {
      logger.info('Request completed', {
        method: req.method,
        url: req.originalUrl,
        userId: req.userId,
        status: res.statusCode,
        durationMs: Date.now() - startedAt,
      });
    });
    next();
  });

  app.use(authMiddleware);
  app.use(express.json({ limit: config.get<string>('server.bodyLimit') }));

  app.use('/api/documents', createDocumentsRouter(documentsService, pdfService, historyService));
  app.use('/api/history', createHistoryRouter(historyService));

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
};
