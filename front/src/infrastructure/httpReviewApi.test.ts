import { ApiError } from '../application/ReviewApi';
import { createHttpReviewApi } from './httpReviewApi';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('createHttpReviewApi', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('appelle GET /metrics', async () => {
    const metrics = [
      { code: 'TEST_COVERAGE', label: 'Couverture', unit: '%', comparison: 'AT_LEAST' },
    ];
    fetchMock.mockResolvedValueOnce(jsonResponse(metrics));

    const api = createHttpReviewApi('http://localhost:8080/');
    const result = await api.getMetrics();

    expect(result).toEqual(metrics);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8080/metrics', expect.anything());
  });

  it("n'envoie le Content-Type JSON que pour les requêtes avec un corps", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));
    fetchMock.mockResolvedValueOnce(jsonResponse({ date: '2026-12-21', cards: [] }));

    const api = createHttpReviewApi('http://localhost:8080');
    await api.getMetrics();
    await api.startReviewSession();

    expect(fetchMock.mock.calls[0][1]?.headers).toBeUndefined();
    expect(fetchMock.mock.calls[1][1]?.headers).toEqual({ 'Content-Type': 'application/json' });
  });

  it('appelle GET /cards avec ou sans paramètres tags', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));
    fetchMock.mockResolvedValueOnce(jsonResponse([]));

    const api = createHttpReviewApi('http://localhost:8080');
    await api.getCards();
    await api.getCards(['back', 'domain']);

    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:8080/cards');
    expect(fetchMock.mock.calls[1][0]).toBe('http://localhost:8080/cards?tags=back&tags=domain');
  });

  it('appelle POST /cards', async () => {
    const created = {
      id: 'card-1',
      module: 'src/a.ts',
      metric: 'TEST_COVERAGE',
      threshold: 80,
      tags: ['back'],
      level: 'LEVEL_1',
      lastReviewDate: null,
    };
    fetchMock.mockResolvedValueOnce(jsonResponse(created, 201));

    const api = createHttpReviewApi('http://localhost:8080');
    const result = await api.createCard({
      module: 'src/a.ts',
      metric: 'TEST_COVERAGE',
      threshold: 80,
      tags: ['back'],
    });

    expect(result).toEqual(created);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/cards',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          module: 'src/a.ts',
          metric: 'TEST_COVERAGE',
          threshold: 80,
          tags: ['back'],
        }),
      }),
    );
  });

  it('appelle POST /review-sessions avec ou sans date', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ date: '2026-12-20', cards: [] }, 201));
    fetchMock.mockResolvedValueOnce(jsonResponse({ date: '2026-12-21', cards: [] }, 201));

    const api = createHttpReviewApi('http://localhost:8080');
    await api.startReviewSession();
    await api.startReviewSession('2026-12-21');

    expect(fetchMock.mock.calls[0][1]?.body).toBe(JSON.stringify({}));
    expect(fetchMock.mock.calls[1][1]?.body).toBe(JSON.stringify({ date: '2026-12-21' }));
  });

  it('appelle POST /cards/:id/evaluation et PATCH /cards/:id/review', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        measuredValue: 12,
        threshold: 10,
        comparison: 'AT_MOST',
        deviationRate: 0.2,
        conformity: 'MINOR_DEVIATION',
      }),
    );
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        card: {
          id: 'card/1',
          module: 'src/a.ts',
          metric: 'CYCLOMATIC_COMPLEXITY',
          threshold: 10,
          tags: [],
          level: 'LEVEL_2',
          lastReviewDate: '2026-12-20',
        },
        evaluation: {
          measuredValue: 12,
          threshold: 10,
          comparison: 'AT_MOST',
          deviationRate: 0.2,
          conformity: 'MINOR_DEVIATION',
        },
        previousLevel: 'LEVEL_1',
        waived: true,
      }),
    );

    const api = createHttpReviewApi('http://localhost:8080');
    await api.evaluateMeasure('card/1', 12);
    await api.reviewCard('card/1', { measuredValue: 12, forceConformity: true });

    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:8080/cards/card%2F1/evaluation');
    expect(fetchMock.mock.calls[0][1]?.method).toBe('POST');
    expect(fetchMock.mock.calls[1][0]).toBe('http://localhost:8080/cards/card%2F1/review');
    expect(fetchMock.mock.calls[1][1]?.method).toBe('PATCH');
  });

  it('lève une ApiError avec le message renvoyé par le serveur ou un repli générique', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Session déjà démarrée.' }, 409));
    fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }));

    const api = createHttpReviewApi('http://localhost:8080');

    await expect(api.startReviewSession('2026-12-20')).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      message: 'Session déjà démarrée.',
    } satisfies Partial<ApiError>);

    await expect(api.getMetrics()).rejects.toMatchObject({
      name: 'ApiError',
      status: 500,
      message: 'Erreur HTTP 500',
    } satisfies Partial<ApiError>);
  });
});
