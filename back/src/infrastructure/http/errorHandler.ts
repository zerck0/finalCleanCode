import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from 'express';
import { ConflictError, NotFoundError } from '../../application/errors.js';
import { DomainError } from '../../domain/shared/DomainError.js';
import { InvalidRequestError } from './validation.js';

/** Encapsule un handler async pour transmettre ses erreurs au middleware d'erreur Express 4. */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}

/** Traduit les erreurs du domaine, de l'application et du HTTP en réponses JSON { message }. */
export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (isMalformedJsonError(error)) {
    res.status(400).json({ message: 'Le corps de la requête JSON est invalide.' });
    return;
  }

  if (error instanceof DomainError || error instanceof InvalidRequestError) {
    res.status(400).json({ message: error.message });
    return;
  }

  if (error instanceof NotFoundError) {
    res.status(404).json({ message: error.message });
    return;
  }

  if (error instanceof ConflictError) {
    res.status(409).json({ message: error.message });
    return;
  }

  res.status(500).json({ message: 'Erreur interne du serveur.' });
};

/** Détecte l'erreur levée par express.json() lorsque le JSON reçu est mal formé. */
function isMalformedJsonError(error: unknown): boolean {
  return (
    error instanceof SyntaxError &&
    'status' in error &&
    error.status === 400 &&
    'body' in error
  );
}
