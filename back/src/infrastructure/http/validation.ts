/** Erreur de format ou de type dans une requête HTTP → renvoyée en 400. */
export class InvalidRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

type JsonObject = Record<string, unknown>;

export function ensureObjectBody(body: unknown): JsonObject {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new InvalidRequestError('Le corps de la requête doit être un objet JSON.');
  }
  return body as JsonObject;
}

export function readRequiredString(body: JsonObject, field: string): string {
  const value = body[field];

  if (typeof value !== 'string') {
    throw new InvalidRequestError(`Le champ "${field}" est requis et doit être une chaîne de caractères.`);
  }

  return value;
}

export function readOptionalString(body: JsonObject, field: string): string | undefined {
  const value = body[field];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'string') {
    throw new InvalidRequestError(`Le champ "${field}" doit être une chaîne de caractères.`);
  }

  return value;
}

export function readRequiredNumber(body: JsonObject, field: string): number {
  const value = body[field];

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new InvalidRequestError(`Le champ "${field}" est requis et doit être un nombre valide.`);
  }

  return value;
}

export function readOptionalBoolean(body: JsonObject, field: string): boolean | undefined {
  const value = body[field];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'boolean') {
    throw new InvalidRequestError(`Le champ "${field}" doit être un booléen.`);
  }

  return value;
}

export function readOptionalStringArray(body: JsonObject, field: string): string[] | undefined {
  const value = body[field];

  if (value === undefined) {
    return undefined;
  }

  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new InvalidRequestError(`Le champ "${field}" doit être un tableau de chaînes de caractères.`);
  }

  return value as string[];
}

/**
 * Normalise le paramètre de requête `tags` (absent, valeur unique ou tableau).
 * Les valeurs vides ou non textuelles sont ignorées.
 */
export function parseTagsQuery(rawTags: unknown): string[] | undefined {
  if (rawTags === undefined) {
    return undefined;
  }

  const values = Array.isArray(rawTags) ? rawTags : [rawTags];
  const tags = values.filter((item): item is string => typeof item === 'string' && item !== '');

  return tags.length > 0 ? tags : undefined;
}
