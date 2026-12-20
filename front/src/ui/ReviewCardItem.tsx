import { useState, type FormEvent } from 'react';
import { ApiError, type ReviewApi } from '../application/ReviewApi';
import {
  formatConformity,
  formatDeviationRate,
  formatLevel,
  formatLevelWithInterval,
  formatThreshold,
} from '../domain/formatters';
import type { Card, Evaluation, Metric, ReviewOutcome } from '../domain/models';

interface ReviewCardItemProps {
  api: ReviewApi;
  card: Card;
  metric?: Metric;
  outcome?: ReviewOutcome;
  onReviewed: (outcome: ReviewOutcome) => void;
}

export function ReviewCardItem({ api, card, metric, outcome, onReviewed }: ReviewCardItemProps) {
  const [measuredInput, setMeasuredInput] = useState('');
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [forceConformity, setForceConformity] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function parseMeasuredValue(): number | null {
    const value = Number(measuredInput);
    if (measuredInput.trim() === '' || !Number.isFinite(value) || value < 0) {
      setError('La mesure doit être un nombre positif ou nul.');
      return null;
    }
    return value;
  }

  async function handleEvaluate() {
    setError(null);
    const measuredValue = parseMeasuredValue();
    if (measuredValue === null) {
      return;
    }

    setEvaluating(true);
    try {
      const result = await api.evaluateMeasure(card.id, measuredValue);
      setEvaluation(result);
      if (result.conformity === 'CONFORM') {
        setForceConformity(false);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de l'évaluation.");
    } finally {
      setEvaluating(false);
    }
  }

  async function handleSubmitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const measuredValue = parseMeasuredValue();
    if (measuredValue === null) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.reviewCard(card.id, {
        measuredValue,
        forceConformity,
      });
      onReviewed(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erreur lors de la validation de la revue.');
    } finally {
      setSubmitting(false);
    }
  }

  if (outcome) {
    return (
      <li className="card-item card-item-done">
        <div className="card-item-header">
          <code className="module-name">{card.module}</code>
          <span className="badge badge-conform">Revue enregistrée</span>
        </div>

        <p className="card-meta">
          <strong>{metric ? metric.label : card.metric}</strong> — mesure :{' '}
          <strong>{outcome.evaluation.measuredValue}</strong> (seuil{' '}
          {formatThreshold(outcome.evaluation.threshold, metric)})
        </p>

        <div className="outcome-summary" role="status">
          <span className={`badge badge-${outcome.evaluation.conformity.toLowerCase()}`}>
            {formatConformity(outcome.evaluation.conformity)} (écart :{' '}
            {formatDeviationRate(outcome.evaluation.deviationRate)})
          </span>
          {outcome.waived && <span className="badge badge-waived">Dérogation appliquée</span>}
          <span className="level-transition">
            {formatLevel(outcome.previousLevel)} →{' '}
            <strong>{formatLevel(outcome.card.level)}</strong>
          </span>
        </div>
      </li>
    );
  }

  return (
    <li className="card-item">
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

      {card.tags.length > 0 && (
        <div className="tag-list">
          {card.tags.map((tag) => (
            <span key={tag} className="tag-static">
              {tag}
            </span>
          ))}
        </div>
      )}

      <form className="review-form" onSubmit={handleSubmitReview} noValidate>
        <div className="inline-form">
          <label htmlFor={`measure-${card.id}`}>
            Mesure{metric?.unit ? ` (${metric.unit})` : ''}
          </label>
          <input
            id={`measure-${card.id}`}
            type="number"
            min="0"
            step="any"
            value={measuredInput}
            onChange={(e) => {
              setMeasuredInput(e.target.value);
              setEvaluation(null);
            }}
            placeholder="0"
            required
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleEvaluate}
            disabled={evaluating || submitting}
          >
            {evaluating ? 'Évaluation…' : 'Évaluer'}
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting || evaluating}>
            {submitting ? 'Enregistrement…' : 'Valider la revue'}
          </button>
        </div>

        {evaluation && (
          <div className="evaluation-box" role="status">
            <span className={`badge badge-${evaluation.conformity.toLowerCase()}`}>
              {formatConformity(evaluation.conformity)}
            </span>
            <span>
              Écart relatif : <strong>{formatDeviationRate(evaluation.deviationRate)}</strong>
            </span>
            {evaluation.conformity !== 'CONFORM' && (
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={forceConformity}
                  onChange={(e) => setForceConformity(e.target.checked)}
                />
                Forcer la conformité (dérogation)
              </label>
            )}
          </div>
        )}

        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </li>
  );
}
