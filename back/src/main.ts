import { CreateCard } from './application/usecases/CreateCard.js';
import { EvaluateMeasure } from './application/usecases/EvaluateMeasure.js';
import { ListCards } from './application/usecases/ListCards.js';
import { ListMetrics } from './application/usecases/ListMetrics.js';
import { ReviewCard } from './application/usecases/ReviewCard.js';
import { StartReviewSession } from './application/usecases/StartReviewSession.js';
import { LastReviewDateSchedulingPolicy } from './domain/session/LastReviewDateSchedulingPolicy.js';
import { SystemClock } from './infrastructure/clock/SystemClock.js';
import { createApp } from './infrastructure/http/createApp.js';
import { InMemoryCardRepository } from './infrastructure/persistence/InMemoryCardRepository.js';
import { InMemoryReviewSessionRepository } from './infrastructure/persistence/InMemoryReviewSessionRepository.js';
import { createSeedCards } from './infrastructure/persistence/seedCards.js';

// Port imposé par le Swagger (servers: http://localhost:8080)
const PORT = 8080;

// Assemblage des dépendances (adaptateurs et cas d'usage)
const cardRepository = new InMemoryCardRepository(createSeedCards());
const sessionRepository = new InMemoryReviewSessionRepository();
const clock = new SystemClock();
const schedulingPolicy = new LastReviewDateSchedulingPolicy();

const app = createApp({
  listMetrics: new ListMetrics(),
  listCards: new ListCards(cardRepository),
  createCard: new CreateCard(cardRepository),
  startReviewSession: new StartReviewSession(
    cardRepository,
    sessionRepository,
    clock,
    schedulingPolicy,
  ),
  evaluateMeasure: new EvaluateMeasure(cardRepository),
  reviewCard: new ReviewCard(cardRepository, sessionRepository),
});

app.listen(PORT, () => {
  console.log(`API démarrée sur http://localhost:${PORT}`);
});
