import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  buildClient,
  createDocument,
  NON_EXISTENT_ID,
  sampleDocument,
  UserClient,
} from '../helpers/client';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

describe('documents API', () => {
  let user1: UserClient;
  let user2: UserClient;

  beforeAll(async () => {
    await startTestDb();
    const client = buildClient();
    user1 = client.as('user-1');
    user2 = client.as('user-2');
  });

  beforeEach(clearTestDb);

  afterAll(stopTestDb);

  describe('POST /api/documents', () => {
    it('creates a document and returns its details', async () => {
      const response = await user1.post('/api/documents').send(sampleDocument());

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: expect.any(String),
        author: 'user-1',
        path: '/engineering/api',
        title: 'API reference',
      });
    });

    it('stores Hebrew text', async () => {
      const created = await createDocument(user1, {
        title: 'אפיון מוצר',
        content: 'תוכן המסמך בעברית',
      });
      const response = await user1.get(`/api/documents/${created.id}`);

      expect(response.body.title).toBe('אפיון מוצר');
      expect(response.body.content).toBe('תוכן המסמך בעברית');
    });

    it('rejects a body with a missing title and names the field', async () => {
      const response = await user1
        .post('/api/documents')
        .send({ path: '/a', content: 'x' });

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'title' })]),
      );
    });

    it('rejects unknown fields', async () => {
      const response = await user1.post('/api/documents').send(sampleDocument({ author: 'someone' }));
      expect(response.status).toBe(400);
    });

    it('rejects a blank path', async () => {
      const response = await user1.post('/api/documents').send(sampleDocument({ path: '   ' }));
      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/documents', () => {
    it('returns an empty list when there are no documents', async () => {
      const response = await user1.get('/api/documents');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('returns summaries without the content', async () => {
      await createDocument(user1);
      const response = await user1.get('/api/documents');

      expect(response.body).toHaveLength(1);
      expect(Object.keys(response.body[0]).sort()).toEqual(['author', 'id', 'path', 'title']);
    });

    it('filters by author', async () => {
      await createDocument(user1, { title: 'Mine' });
      await createDocument(user2, { title: 'Theirs' });

      const response = await user1.get('/api/documents?author=user-2');

      expect(response.body.map((doc: { title: string }) => doc.title)).toEqual(['Theirs']);
    });

    it('filters by path prefix, including nested paths but not look-alike siblings', async () => {
      await createDocument(user1, { path: '/eng', title: 'exact' });
      await createDocument(user1, { path: '/eng/api', title: 'nested' });
      await createDocument(user1, { path: '/engineering', title: 'sibling' });
      await createDocument(user1, { path: '/hr', title: 'other' });

      const response = await user1.get('/api/documents?pathPrefix=/eng');
      const titles = response.body.map((doc: { title: string }) => doc.title).sort();

      expect(titles).toEqual(['exact', 'nested']);
    });

    it('sorts ascending and descending', async () => {
      await createDocument(user1, { title: 'B' });
      await createDocument(user1, { title: 'A' });
      await createDocument(user1, { title: 'C' });

      const ascending = await user1.get('/api/documents?sortBy=title');
      const descending = await user1.get('/api/documents?sortBy=-title');
      const titles = (response: { body: { title: string }[] }) => response.body.map((d) => d.title);

      expect(titles(ascending)).toEqual(['A', 'B', 'C']);
      expect(titles(descending)).toEqual(['C', 'B', 'A']);
    });
  });

  describe('GET /api/documents/:id', () => {
    it('returns the full document', async () => {
      const created = await createDocument(user1);
      const response = await user1.get(`/api/documents/${created.id}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: created.id,
        author: 'user-1',
        path: '/engineering/api',
        title: 'API reference',
        content: 'Endpoints and examples',
        lastUpdatedBy: 'user-1',
      });
      expect(response.body.createdAt).toEqual(expect.any(String));
      expect(response.body.lastUpdatedAt).toEqual(expect.any(String));
    });

    it('returns 404 for a document that does not exist', async () => {
      const response = await user1.get(`/api/documents/${NON_EXISTENT_ID}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Document not found');
    });
  });

  describe('GET /api/documents/:id/pdf', () => {
    it('returns a PDF that embeds the bundled Hebrew font', async () => {
      const created = await createDocument(user1, {
        title: 'אפיון מוצר',
        content: 'תוכן המסמך בעברית',
      });

      const response = await user1
        .get(`/api/documents/${created.id}/pdf`)
        .buffer(true)
        .parse((res, callback) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => callback(null, Buffer.concat(chunks)));
        });

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('application/pdf');
      expect(response.headers['content-disposition']).toContain(`document-${created.id}.pdf`);

      const pdf = response.body as Buffer;
      expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
      expect(pdf.toString('latin1')).toContain('Heebo-Regular');
    });

    it('returns 404 for a document that does not exist', async () => {
      const response = await user1.get(`/api/documents/${NON_EXISTENT_ID}/pdf`);
      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/documents/:id', () => {
    it('applies a partial update and keeps the other fields', async () => {
      const created = await createDocument(user1);

      const update = await user2.put(`/api/documents/${created.id}`).send({ title: 'Renamed' });
      const after = await user1.get(`/api/documents/${created.id}`);

      expect(update.status).toBe(200);
      expect(update.body).toMatchObject({ id: created.id, title: 'Renamed', path: '/engineering/api' });
      expect(after.body.content).toBe('Endpoints and examples');
      expect(after.body.author).toBe('user-1');
      expect(after.body.lastUpdatedBy).toBe('user-2');
    });

    it('rejects an empty update', async () => {
      const created = await createDocument(user1);
      const response = await user1.put(`/api/documents/${created.id}`).send({});

      expect(response.status).toBe(400);
    });

    it('rejects unknown fields', async () => {
      const created = await createDocument(user1);
      const response = await user1.put(`/api/documents/${created.id}`).send({ author: 'x' });

      expect(response.status).toBe(400);
    });

    it('returns 404 for a document that does not exist', async () => {
      const response = await user1.put(`/api/documents/${NON_EXISTENT_ID}`).send({ title: 'x' });
      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/documents/:id', () => {
    it('deletes the document and returns its details', async () => {
      const created = await createDocument(user1);

      const response = await user2.delete(`/api/documents/${created.id}`);
      const after = await user1.get(`/api/documents/${created.id}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ id: created.id, title: 'API reference' });
      expect(after.status).toBe(404);
    });

    it('returns 404 for a document that does not exist', async () => {
      const response = await user1.delete(`/api/documents/${NON_EXISTENT_ID}`);
      expect(response.status).toBe(404);
    });
  });
});
