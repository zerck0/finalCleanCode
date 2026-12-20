import { useState, type FormEvent } from 'react';
import { ApiError, type ReviewApi } from '../application/ReviewApi';
import { formatComparisonSymbol, parseTagsInput } from '../domain/formatters';
import type { Card, Metric, MetricCode } from '../domain/models';

interface CardFormProps {
  api: ReviewApi;
  metrics: Metric[];
  onCardCreated: (card: Card) => void;
}

export function CardForm({ api, metrics, onCardCreated }: CardFormProps) {
  const [modulePath, setModulePath] = useState('');
  const [metricCode, setMetricCode] = useState<MetricCode | ''>('');
  const [thresholdInput, setThresholdInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const selectedMetricCode = metricCode || metrics[0]?.code || '';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmedModule = modulePath.trim();
    if (!trimmedModule) {
      setError('Le nom du module est requis.');
      return;
    }

    if (!selectedMetricCode) {
      setError('Veuillez sélectionner une métrique.');
      return;
    }

    const threshold = Number(thresholdInput);
    if (thresholdInput.trim() === '' || !Number.isFinite(threshold) || threshold <= 0) {
      setError('Le seuil doit être un nombre strictement positif.');
      return;
    }

    const tags = parseTagsInput(tagsInput);

    setSubmitting(true);
    try {
      const created = await api.createCard({
        module: trimmedModule,
        metric: selectedMetricCode,
        threshold,
        tags,
      });
      setModulePath('');
      setThresholdInput('');
      setTagsInput('');
      setSuccessMessage(`Fiche créée pour « ${created.module} » au niveau 1.`);
      onCardCreated(created);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="create-card-heading">
      <h2 id="create-card-heading">Créer une fiche de revue</h2>
      <form className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="card-module">Module</label>
          <input
            id="card-module"
            type="text"
            value={modulePath}
            onChange={(e) => setModulePath(e.target.value)}
            placeholder="src/order/OrderService.ts"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="card-metric">Métrique</label>
          <select
            id="card-metric"
            value={selectedMetricCode}
            onChange={(e) => setMetricCode(e.target.value as MetricCode)}
            disabled={metrics.length === 0}
          >
            {metrics.map((metric) => (
              <option key={metric.code} value={metric.code}>
                {metric.label} ({formatComparisonSymbol(metric.comparison)} seuil
                {metric.unit ? ` ${metric.unit}` : ''})
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="card-threshold">Seuil</label>
          <input
            id="card-threshold"
            type="number"
            min="0.01"
            step="any"
            value={thresholdInput}
            onChange={(e) => setThresholdInput(e.target.value)}
            placeholder="10"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="card-tags">Tags (séparés par des virgules)</label>
          <input
            id="card-tags"
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="back, domain"
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Création…' : 'Créer la fiche'}
          </button>
        </div>
      </form>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      {successMessage && (
        <p className="alert alert-success" role="status">
          {successMessage}
        </p>
      )}
    </section>
  );
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return 'Impossible de contacter le serveur.';
}
