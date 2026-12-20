import type { UserId } from '../../domain/user/UserId.js';

/**
 * Identifie l'utilisateur connecté à partir de la requête (ex. un jeton).
 *
 * PRÉVU, NON IMPLÉMENTÉ : le sujet demande seulement d'anticiper l'authentification.
 * En attendant, la couche HTTP utilise DEFAULT_USER_ID.
 */
export interface AuthenticationPort {
  authenticate(token: string): Promise<UserId | null>;
}
