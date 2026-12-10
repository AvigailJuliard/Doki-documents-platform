import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  buildClient,
  createDocument,
  NON_EXISTENT_ID,
  UserClient,
  waitForHistory,
} from '../helpers/client';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

type Entry = {
  user: string;
  documentId: string;
  documentPath: string;
  documentAuthor: string;
  timestamp: string;
  operationType: string;
};

describe('history API', () => {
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

  it('records CREATE, UPDATE and DELETE operations with who did what', async () => {
    const created = await createDocument(user1, { path: '/product/specs' });
    await user2.put(`/api/documents/${created.id}`).send({ title: 'Updated' });
    await user2.delete(`/api/documents/${created.id}`);

    const history = await waitForHistory(user1, `documentId=${created.id}`, 3);
    const entries: Entry[] = history.data;

    expect(entries.map((entry) => entry.operationType).sort()).toEqual(['CREATE', 'DELETE', 'UPDATE']);
    expect(entries.find((entry) => entry.operationType === 'CREATE')).toMatchObject({
      user: 'user-1',
      documentId: created.id,
      documentPath: '/product/specs',
      documentAuthor: 'user-1',
    });
    expect(entries.find((entry) => entry.operationType === 'UPDATE')?.user).toBe('user-2');
    expect(entries.find((entry) => entry.operationType === 'DELETE')?.user).toBe('user-2');
    expect(entries.every((entry) => !Number.isNaN(Date.parse(entry.timestamp)))).toBe(true);
  });

  it('does not record operations that failed', async () => {
    await user1.put(`/api/documents/${NON_EXISTENT_ID}`).send({ title: 'x' });
    await user1.delete(`/api/documents/${NON_EXISTENT_ID}`);
    await user1.post('/api/documents').send({ path: '/a' });

    const response = await user1.get('/api/history');

    expect(response.body.totalItems).toBe(0);
  });

  it('filters by operation type', async () => {
    const created = await createDocument(user1);
    await user1.put(`/api/documents/${created.id}`).send({ title: 'Updated' });
    await waitForHistory(user1, `documentId=${created.id}`, 2);

    const history = await waitForHistory(
      user1,
      `documentId=${created.id}&operationType=UPDATE`,
      1,
    );

    expect(history.data[0].operationType).toBe('UPDATE');
  });

  it('filters by user and by document author', async () => {
    const mine = await createDocument(user1, { title: 'Mine' });
    const theirs = await createDocument(user2, { title: 'Theirs' });
    await waitForHistory(user1, `documentId=${mine.id}`, 1);
    await waitForHistory(user1, `documentId=${theirs.id}`, 1);

    const byUser = await user1.get('/api/history?user=user-2');
    const byAuthor = await user1.get('/api/history?documentAuthor=user-1');

    expect(byUser.body.data.map((entry: Entry) => entry.documentId)).toEqual([theirs.id]);
    expect(byAuthor.body.data.map((entry: Entry) => entry.documentId)).toEqual([mine.id]);
  });

  it('filters by path prefix', async () => {
    const eng = await createDocument(user1, { path: '/eng/api' });
    const hr = await createDocument(user1, { path: '/hr/onboarding' });
    await waitForHistory(user1, `documentId=${eng.id}`, 1);
    await waitForHistory(user1, `documentId=${hr.id}`, 1);

    const response = await user1.get('/api/history?pathPrefix=/eng');

    expect(response.body.data.map((entry: Entry) => entry.documentId)).toEqual([eng.id]);
  });

  it('paginates the results', async () => {
    await createDocument(user1);
    await createDocument(user1);
    await createDocument(user1);
    await waitForHistory(user1, 'user=user-1', 3);

    const first = await user1.get('/api/history?user=user-1&limit=2&page=1');
    const second = await user1.get('/api/history?user=user-1&limit=2&page=2');

    expect(first.body).toMatchObject({ page: 1, limit: 2, totalItems: 3, totalPages: 2 });
    expect(first.body.data).toHaveLength(2);
    expect(second.body).toMatchObject({ page: 2, limit: 2, totalItems: 3, totalPages: 2 });
    expect(second.body.data).toHaveLength(1);
  });

  it('falls back to the default page size for invalid pagination values', async () => {
    const response = await user1.get('/api/history?page=0&limit=abc');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ page: 1, limit: 10 });
  });

  it('clears the history', async () => {
    const created = await createDocument(user1);
    await waitForHistory(user1, `documentId=${created.id}`, 1);

    const cleared = await user1.delete('/api/history');
    const after = await user1.get(`/api/history?documentId=${created.id}`);

    expect(cleared.status).toBe(200);
    expect(cleared.body.message).toBe('History cleared successfully');
    expect(cleared.body.deletedCount).toBeGreaterThanOrEqual(1);
    expect(after.body.totalItems).toBe(0);
  });
});
