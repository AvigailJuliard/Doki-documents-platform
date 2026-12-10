import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildClient } from '../helpers/client';
import { startTestDb, stopTestDb } from '../helpers/db';

describe('app', () => {
  let client: ReturnType<typeof buildClient>;

  beforeAll(async () => {
    await startTestDb();
    client = buildClient();
  });

  afterAll(stopTestDb);

  describe('authentication', () => {
    it('rejects a documents request without the X-User-Id header', async () => {
      const response = await client.anonymous().get('/api/documents');

      expect(response.status).toBe(401);
      expect(response.body.status).toBe(401);
      expect(response.body.message).toContain('X-User-Id');
    });

    it('rejects a history request without the X-User-Id header', async () => {
      const response = await client.anonymous().get('/api/history');
      expect(response.status).toBe(401);
    });

    it('rejects a blank X-User-Id header', async () => {
      const response = await client.anonymous().get('/api/documents').set('X-User-Id', '   ');
      expect(response.status).toBe(401);
    });
  });

  describe('error handling', () => {
    it('returns 404 for an unknown route', async () => {
      const response = await client.as('user-1').get('/api/unknown');

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Route not found: GET /api/unknown');
    });

    it('returns 400 for a malformed JSON body', async () => {
      const response = await client
        .as('user-1')
        .post('/api/documents')
        .set('Content-Type', 'application/json')
        .send('{"path": ');

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Malformed request');
    });
  });
});
