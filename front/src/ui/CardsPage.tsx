import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, type ReviewApi } from '../application/ReviewApi';
import {
  collectAvailableTags,
  formatLevelWithInterval,
  formatThreshold,
  parseTagsInput,
} from '../domain/formatters';
import type { Card, Metric, MetricCode } from '../domain/models';
import { CardForm } from './CardForm';

interface CardsPageProps {
  api: ReviewApi;
  metrics: Metric[];
  cardsVersion: number;
}

export function CardsPage({ api, metrics, cardsVersion }: CardsPageProps) {
  const [cards, setCards] = useState<Card[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const metricsByCode = new Map<MetricCode, Metric>(metrics.map((m) => [m.code, m]));

  useEffect(() => {
    let cancelled = false;

    async function loadCards() {
      setLoading(true);
      setError(null);
      try {
        const result = await api.getCards(selectedTags.length > 0 ? selectedTags : undefined);
        if (cancelled) {
          return;
        }
        setCards(result);
        setAvailableTags((prev) => {
          const merged = new Set([...prev, ...collectAvailableTags(result)]);
          return [...merged].sort((a, b) => a.localeCompare(b));
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Erreur lors du chargement des fiches.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCards();
    return () => {
      cancelled = true;
    };
  }, [api, selectedTags, cardsVersion]);

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }

  function handleAddCustomTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseTagsInput(customTagInput);
    if (parsed.length === 0) {
      return;
    }
    setSelectedTags((prev) => [...new Set([...prev, ...parsed])]);
    setAvailableTags((prev) => [...new Set([...prev, ...parsed])].sort((a, b) => a.localeCompare(b)));
    setCustomTagInput('');
  }

  function handleCardCreated(created: Card) {
    setAvailableTags((prev) =>
      [...new Set([...prev, ...created.tags])].sort((a, b) => a.localeCompare(b)),
    );
    const matchesFilter =
      selectedTags.length === 0 || created.tags.some((tag) => selectedTags.includes(tag));
    if (matchesFilter) {
      setCards((prev) => [...prev, created]);
    }
  }

  return (
    <div className="page-stack">
      <CardForm api={api} metrics={metrics} onCardCreated={handleCardCreated} />

      <section className="panel" aria-labelledby="cards-list-heading">
        <div className="section-header">
          <h2 id="cards-list-heading">Fiches de revue ({cards.length})</h2>
          {selectedTags.length > 0 && (
            <button type="button" className="btn btn-secondary" onClick={() => setSelectedTags([])}>
              Réinitialiser le filtre
            </button>
          )}
        </div>

        <div className="filter-bar">
          <div className="tag-list" aria-label="Filtrer par tags">
            {availableTags.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  className={`tag-chip ${active ? 'tag-chip-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <form className="inline-form" onSubmit={handleAddCustomTag}>
            <label htmlFor="tag-filter-input" className="sr-only">
              Ajouter un tag au filtre
            </label>
            <input
              id="tag-filter-input"
              type="text"
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              placeholder="Filtrer par tag…"
            />
            <button type="submit" className="btn btn-secondary">
              Ajouter
            </button>
          </form>
        </div>

        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <p className="muted">Chargement des fiches…</p>
        ) : cards.length === 0 ? (
          <p className="muted">Aucune fiche ne correspond aux critères sélectionnés.</p>
        ) : (
          <ul className="card-list">
            {cards.map((card) => {
              const metric = metricsByCode.get(card.metric);
              return (
                <li key={card.id} className="card-item">
                  <div className="card-item-header">
                    <code className="module-name">{card.module}</code>
                    <span className={`badge badge-level badge-${card.level.toLowerCase()}`}>
                      {formatLevelWithInterval(card.level)}
                    </span>
                  </div>

                  <p className="card-meta">
                    <strong>{metric ? metric.label : card.metric}</strong> — seuil{' '}
                    <span>{formatThreshold(card.threshold, metric)}</span>
                  </p>

                  <div className="card-item-footer">
                    <div className="tag-list">
                      {card.tags.length > 0 ? (
                        card.tags.map((tag) => (
                          <span key={tag} className="tag-static">
                            {tag}
                          </span>
                        ))
                      ) : (
                        <span className="muted">Sans tag</span>
                      )}
                    </div>
                    <span className="muted">
                      Dernière revue : {card.lastReviewDate ?? 'jamais'}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
