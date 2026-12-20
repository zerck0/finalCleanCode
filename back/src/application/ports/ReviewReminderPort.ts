import type { UserId } from '../../domain/user/UserId.js';

/**
 * Notifie l'utilisateur à l'heure de son choix pour lancer sa session de revue.
 *
 * PRÉVU, NON IMPLÉMENTÉ : besoin uniquement architectural dans le sujet.
 * Une implémentation pourrait envoyer un e-mail ou une notification navigateur.
 */
export interface ReviewReminderPort {
  scheduleDailyReminder(userId: UserId, hour: string): Promise<void>;
}
