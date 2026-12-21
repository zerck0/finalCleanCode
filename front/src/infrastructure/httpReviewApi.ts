import { ApiError, type ReviewApi } from '../application/ReviewApi';
import type {
  Card,
  CreateCardInput,
  Evaluation,
  Metric,
  ReviewOutcome,
  ReviewRequest,
  ReviewSession,
} from '../domain/models';

export function createHttpReviewApi(baseUrl: string): ReviewApi {
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');

  async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    // Le Content-Type n'est utile que si la requête envoie un corps JSON
    const headers = init?.body === undefined ? init?.headers : { 'Content-Type': 'application/json', ...init.headers };
    const response = await fetch(`${normalizedBaseUrl}${path}`, { ...init, headers });

    if (!response.ok) {
      const message = await extractErrorMessage(response);
      throw new ApiError(response.status, message);
    }

    return (await response.json()) as T;
  }

  return {
    getMetrics(): Promise<Metric[]> {
      return requestJson<Metric[]>('/metrics');
    },

    getCards(tags?: string[]): Promise<Card[]> {
      const query = buildTagsQuery(tags);
      return requestJson<Card[]>(`/cards${query}`);
    },

    createCard(input: CreateCardInput): Promise<Card> {
      return requestJson<Card>('/cards', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },

    startReviewSession(date?: string): Promise<ReviewSession> {
      const body = date ? { date } : {};
      return requestJson<ReviewSession>('/review-sessions', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },

    evaluateMeasure(cardId: string, measuredValue: number): Promise<Evaluation> {
      return requestJson<Evaluation>(`/cards/${encodeURIComponent(cardId)}/evaluation`, {
        method: 'POST',
        body: JSON.stringify({ measuredValue }),
      });
    },

    reviewCard(cardId: string, request: ReviewRequest): Promise<ReviewOutcome> {
      return requestJson<ReviewOutcome>(`/cards/${encodeURIComponent(cardId)}/review`, {
        method: 'PATCH',
        body: JSON.stringify(request),
      });
    },
  };
}

function buildTagsQuery(tags?: string[]): string {
  if (!tags || tags.length === 0) {
    return '';
  }

  const params = new URLSearchParams();
  for (const tag of tags) {
    params.append('tags', tag);
  }
  return `?${params.toString()}`;
}

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === 'string' && body.message.trim() !== '') {
      return body.message;
    }
  } catch {
    // Le corps de l'erreur n'est pas du JSON : on garde le message générique ci-dessous
  }
  return `Erreur HTTP ${response.status}`;
}
