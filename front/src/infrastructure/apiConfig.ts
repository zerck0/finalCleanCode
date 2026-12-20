const DEFAULT_API_URL = 'http://localhost:8080';

/**
 * URL du back appelé par le front.
 * Configurable pour pouvoir se brancher sur le back de l'examinateur.
 */
export const API_URL: string = import.meta.env.VITE_API_URL ?? DEFAULT_API_URL;
