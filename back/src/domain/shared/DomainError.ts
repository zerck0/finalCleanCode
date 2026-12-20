/**
 * Erreur levée quand une règle métier n'est pas respectée.
 * La couche HTTP la traduira en réponse 400.
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}
