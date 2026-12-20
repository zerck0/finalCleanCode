/**
 * Identifiant de l'utilisateur propriétaire des fiches et des sessions.
 *
 * L'authentification n'est pas implémentée (voir AuthenticationPort) :
 * en attendant, toutes les requêtes utilisent DEFAULT_USER_ID.
 */
export type UserId = string;

export const DEFAULT_USER_ID: UserId = 'default-user';
