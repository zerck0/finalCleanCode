import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/infrastructure/http/createApp.js';

describe('createApp', () => {
  it('autorise les appels venant d\'une autre origine (CORS)', async () => {
    const app = createApp();

    const response = await request(app)
      .get('/une-route-quelconque')
      .set('Origin', 'http://localhost:5173');

    expect(response.headers['access-control-allow-origin']).toBe('*');
  });
});
