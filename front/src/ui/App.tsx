import { useEffect, useState } from 'react';
import { ApiError, type ReviewApi } from '../application/ReviewApi';
import type { Metric, ReviewOutcome, ReviewSession } from '../domain/models';
import { API_URL } from '../infrastructure/apiConfig';
import { createHttpReviewApi } from '../infrastructure/httpReviewApi';
import { CardsPage } from './CardsPage';
import { ReviewSessionPage } from './ReviewSessionPage';

type Tab = 'cards' | 'session';

interface AppProps {
  api?: ReviewApi;
}

const defaultApi = createHttpReviewApi(API_URL);

export function App({ api = defaultApi }: AppProps) {
  const [activeTab, setActiveTab] = useState<Tab>('cards');
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [session, setSession] = useState<ReviewSession | null>(null);
  const [outcomes, setOutcomes] = useState<Record<string, ReviewOutcome>>({});
  const [cardsVersion, setCardsVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadMetrics() {
      setMetricsError(null);
      try {
        const result = await api.getMetrics();
        if (!cancelled) {
          setMetrics(result);
        }
      } catch (err) {
        if (!cancelled) {
          setMetricsError(
            err instanceof ApiError ? err.message : 'Impossible de charger les métriques.',
          );
        }
      }
    }

    loadMetrics();
    return () => {
      cancelled = true;
    };
  }, [api]);

  function handleSessionStarted(started: ReviewSession) {
    setSession(started);
    setOutcomes({});
  }

  function handleCardReviewed(outcome: ReviewOutcome) {
    setOutcomes((prev) => ({
      ...prev,
      [outcome.card.id]: outcome,
    }));
    setCardsVersion((prev) => prev + 1);
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Revue de code espacée</h1>
          <p className="muted">Planifiez vos revues de code par répétition espacée</p>
        </div>

        <nav className="tabs" aria-label="Navigation principale">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'cards' ? 'tab-btn-active' : ''}`}
            aria-current={activeTab === 'cards' ? 'page' : undefined}
            onClick={() => setActiveTab('cards')}
          >
            Fiches
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'session' ? 'tab-btn-active' : ''}`}
            aria-current={activeTab === 'session' ? 'page' : undefined}
            onClick={() => setActiveTab('session')}
          >
            Session du jour
          </button>
        </nav>
      </header>

      <main className="app-main">
        {metricsError && (
          <p className="alert alert-error" role="alert">
            {metricsError}
          </p>
        )}

        {activeTab === 'cards' ? (
          <CardsPage api={api} metrics={metrics} cardsVersion={cardsVersion} />
        ) : (
          <ReviewSessionPage
            api={api}
            metrics={metrics}
            session={session}
            outcomes={outcomes}
            onSessionStarted={handleSessionStarted}
            onCardReviewed={handleCardReviewed}
          />
        )}
      </main>
    </div>
  );
}
