# Glossaire du domaine (langage omniprésent)

Les noms du code suivent ceux du contrat d'API (`docs/swagger.yaml`) pour que le domaine,
l'API et le front parlent la même langue. Le code est en anglais, la documentation en français.

## Concepts

| Terme métier (FR) | Nom dans le code | Type DDD | Définition |
|---|---|---|---|
| Fiche de revue | `Card` | Entité (racine d'agrégat) | Un module à surveiller (chemin non vide), une métrique, un seuil, un niveau et des tags. |
| Métrique | `Metric` | Objet valeur | Mesure de qualité : code, libellé, unité et sens de comparaison. |
| Code de métrique | `MetricCode` | Énumération | `TEST_COVERAGE`, `CYCLOMATIC_COMPLEXITY`, `FUNCTION_LENGTH`, `PARAMETER_COUNT`, `DUPLICATION_RATE`. |
| Sens de comparaison | `Comparison` | Énumération | `AT_LEAST` (conforme si mesure ≥ seuil) ou `AT_MOST` (conforme si mesure ≤ seuil). |
| Catalogue des métriques | `MetricCatalog` | Service / registre | Liste des métriques disponibles. Ajouter une métrique = ajouter une entrée. |
| Seuil | `Threshold` | Objet valeur | Valeur à respecter. Toujours strictement positive. |
| Mesure | `MeasuredValue` | Objet valeur | Valeur relevée pendant la revue. Positive ou nulle. |
| Niveau | `Level` | Objet valeur | De 1 à 6, ou `STABILIZED` quand la fiche est sortie du système. Connaît son délai de revue : 1, 2, 3, 5, 8, 13 jours. |
| Écart | `Deviation` | Objet valeur | Écart relatif au seuil : `|mesure − seuil| / seuil` (0 si conforme). |
| Tolérance d'écart mineur | `MINOR_DEVIATION_TOLERANCE` | Constante | 20 % : au-delà, l'écart est majeur. |
| Conformité | `Conformity` | Énumération | `CONFORM`, `MINOR_DEVIATION` ou `MAJOR_DEVIATION`. |
| Évaluation | `Evaluation` | Objet valeur | Résultat de la comparaison mesure / seuil, sans modifier la fiche. |
| Dérogation | `waived` / `forceConformity` | Option de revue | La fiche est considérée conforme quelle que soit la mesure. |
| Résultat d'une revue | `ReviewOutcome` | Objet valeur | La mesure saisie, l'évaluation, le niveau avant et après. |
| Session de revue | `ReviewSession` | Racine d'agrégat | La revue du jour : la date et les fiches proposées. Une seule par jour. |
| Politique de planification | `ReviewSchedulingPolicy` | Interface (stratégie) | Décide si une fiche est à revoir à une date donnée (calendrier ou date de dernière revue). |
| Tag | `Tag` | Objet valeur | Étiquette libre posée sur une fiche (équipe, couche, langage…). |
| Utilisateur | `UserId` | Objet valeur | Propriétaire d'une fiche. Prévu dans l'architecture, non implémenté. |

## Ports (interfaces du domaine vers l'extérieur)

| Port | Rôle |
|---|---|
| `CardRepository` | Lire et enregistrer les fiches. |
| `ReviewSessionRepository` | Lire et enregistrer les sessions de revue. |
| `Clock` | Donner la date du jour (permet de tester avec une date fixe). |
| `AuthenticationPort` | Identifier l'utilisateur connecté. Prévu, non implémenté. |
| `ReviewReminderPort` | Notifier l'utilisateur à l'heure choisie. Prévu, non implémenté. |

## Règles métier

1. Une fiche créée commence au niveau 1.
2. Conforme : la fiche monte d'un niveau. Au niveau 6, elle devient `STABILIZED` et n'est plus proposée.
3. Écart ≤ 20 % : écart mineur, la fiche descend d'un niveau (minimum 1).
4. Écart > 20 % : écart majeur, la fiche revient au niveau 1.
5. Dérogation : la fiche est traitée comme conforme.
6. Une seule session de revue par jour.
7. Une session propose les fiches dont le délai est écoulé, plus celles non évaluées lors de la session précédente.
8. Une mesure égale au seuil est conforme.
9. Revoir une fiche absente de la session du jour, déjà revue ou stabilisée est refusé.
10. Calendrier (version de base) : un niveau est revu les jours multiples de son délai, le jour 1 étant celui de la première session.
    Bonus 1 : une fiche est revue quand « date de dernière revue + délai du niveau » est atteinte.
