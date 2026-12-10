import config from 'config';
import { Router } from 'express';
import { historyMiddleware } from '../middlewares/history.middleware';
import {
  createDocumentSchema,
  updateDocumentSchema,
  validateBody,
} from '../middlewares/validation.middleware';
import { DocumentsService } from '../services/documents.service';
import { HistoryService } from '../services/history.service';
import { PdfService } from '../services/pdf.service';
import { parseDocumentQuery } from '../utils/query';

type IdParams = { id: string };

export const createDocumentsRouter = (
  documentsService: DocumentsService,
  pdfService: PdfService,
  historyService: HistoryService,
): Router => {
  const router = Router();

  router.post(
    '/',
    validateBody(createDocumentSchema),
    historyMiddleware(historyService, 'CREATE'),
    async (req, res) => {
      const document = await documentsService.create(req.body, req.userId as string);
      res.status(201).json(document);
    },
  );

  router.get('/', async (req, res) => {
    res.status(200).json(await documentsService.getAll(parseDocumentQuery(req.query)));
  });

  router.get<IdParams>('/:id', async (req, res) => {
    res.status(200).json(await documentsService.getById(req.params.id));
  });

  router.get<IdParams>('/:id/pdf', async (req, res) => {
    const document = await documentsService.getById(req.params.id);
    const pdf = await pdfService.generate(document);

    res.attachment(`${config.get<string>('pdf.fileNamePrefix')}-${document.id}.pdf`);
    res.status(200).send(pdf);
  });

  router.put(
    '/:id',
    validateBody(updateDocumentSchema),
    historyMiddleware(historyService, 'UPDATE'),
    async (req, res) => {
      const id = req.params.id as string;
      res.status(200).json(await documentsService.update(id, req.body, req.userId as string));
    },
  );

  router.delete('/:id', historyMiddleware(historyService, 'DELETE'), async (req, res) => {
    const id = req.params.id as string;
    res.status(200).json(await documentsService.delete(id, req.userId as string));
  });

  return router;
};
