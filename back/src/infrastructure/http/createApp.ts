import cors from 'cors';
import express, { type Express } from 'express';

/**
 * Construit l'application HTTP.
 * Les routes du Swagger seront branchées ici au fur et à mesure (étape 4).
 */
export function createApp(): Express {
  const app = express();

  // CORS obligatoire : le front de l'examinateur appellera notre back depuis une autre origine
  app.use(cors());
  app.use(express.json());

  return app;
}
