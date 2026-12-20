import { useState, type FormEvent } from 'react';
import { ApiError, type ReviewApi } from '../application/ReviewApi';
import type { Metric, MetricCode, ReviewOutcome, ReviewSession } from '../domain/models';
import { ReviewCardItem } from './ReviewCardItem';

interface ReviewSessionPageProps {
  api: ReviewApi;
  metrics: Metric[];
  session: ReviewSession | null;
  outcomes: Record<string, ReviewOutcome>;
  onSessionStarted: (session: ReviewSession) => void;
  onCardReviewed: (outcome: ReviewOutcome) => void;
}

export function ReviewSessionPage({
  api,
  metrics,
  session,
  outcomes,
  onSessionStarted,
  onCardReviewed,
}: ReviewSessionPageProps) {
  const [dateInput, setDateInput] = useState('');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const metricsByCode = new Map<MetricCode, Metric>(metrics.map((m) => [m.code, m]));

  async function handleStartSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStarting(true);
    try {
      const started = await api.startReviewSession(dateInput || undefined);
      onSessionStarted(started);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Impossible de démarrer la session de revue.',
      );
    } finally {
      setStarting(false);
    }
  }

  const reviewedCount = session ? session.cards.filter((card) => outcomes[card.id]).length : 0;

  return (
    <div className="page-stack">
      <section className="panel" aria-labelledby="start-session-heading">
        <h2 id="start-session-heading">Démarrer une session de revue</h2>
        <form className="inline-form" onSubmit={handleStartSession}>
          <label htmlFor="session-date">Date (optionnelle)</label>
          <input
            id="session-date"
            type="date"
            value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={starting}>
            {starting ? 'Démarrage…' : 'Lancer la session'}
          </button>
        </form>
        <p className="muted">
          Sans date saisie, la date du jour est utilisée. Une seule session est autorisée par jour.
        </p>

        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}
      </section>

      {session && (
        <section className="panel" aria-labelledby="session-cards-heading">
          <div className="section-header">
            <h2 id="session-cards-heading">Session du {session.date}</h2>
            <span className="muted">
              {reviewedCount} / {session.cards.length} fiches revues
            </span>
          </div>

          {session.cards.length === 0 ? (
            <p className="muted">Aucune fiche à revoir pour cette session.</p>
          ) : (
            <ul className="card-list">
              {session.cards.map((card) => (
                <ReviewCardItem
                  key={card.id}
                  api={api}
                  card={card}
                  metric={metricsByCode.get(card.metric)}
                  outcome={outcomes[card.id]}
                  onReviewed={onCardReviewed}
                />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
