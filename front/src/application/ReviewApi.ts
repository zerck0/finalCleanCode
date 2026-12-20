import type {
  Card,
  CreateCardInput,
  Evaluation,
  Metric,
  ReviewOutcome,
  ReviewRequest,
  ReviewSession,
} from '../domain/models';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export interface ReviewApi {
  getMetrics(): Promise<Metric[]>;
  getCards(tags?: string[]): Promise<Card[]>;
  createCard(input: CreateCardInput): Promise<Card>;
  startReviewSession(date?: string): Promise<ReviewSession>;
  evaluateMeasure(cardId: string, measuredValue: number): Promise<Evaluation>;
  reviewCard(cardId: string, request: ReviewRequest): Promise<ReviewOutcome>;
}
