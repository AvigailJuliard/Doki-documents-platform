import request from 'supertest';
import { expect, vi } from 'vitest';
import { createApp } from '../../src/app';

export const buildClient = () => {
  const app = createApp();

  // A client that sends the X-User-Id header on every request
  const as = (userId: string) => ({
    get: (url: string) => request(app).get(url).set('X-User-Id', userId),
    post: (url: string) => request(app).post(url).set('X-User-Id', userId),
    put: (url: string) => request(app).put(url).set('X-User-Id', userId),
    delete: (url: string) => request(app).delete(url).set('X-User-Id', userId),
  });

  return { app, as, anonymous: () => request(app) };
};

export type UserClient = ReturnType<ReturnType<typeof buildClient>['as']>;

export const sampleDocument = (overrides: Record<string, unknown> = {}) => ({
  path: '/engineering/api',
  title: 'API reference',
  content: 'Endpoints and examples',
  ...overrides,
});

export const createDocument = async (
  client: UserClient,
  overrides: Record<string, unknown> = {},
): Promise<{ id: string; author: string; path: string; title: string }> => {
  const response = await client.post('/api/documents').send(sampleDocument(overrides));
  expect(response.status).toBe(201);
  return response.body;
};

// History is recorded after the response is sent, so poll until it shows up
export const waitForHistory = (client: UserClient, query: string, expectedTotal: number) =>
  vi.waitFor(
    async () => {
      const response = await client.get(`/api/history?${query}`);
      expect(response.body.totalItems).toBe(expectedTotal);
      return response.body;
    },
    { timeout: 5000, interval: 50 },
  );

export const NON_EXISTENT_ID = '64b7f0f0f0f0f0f0f0f0f0f0';
