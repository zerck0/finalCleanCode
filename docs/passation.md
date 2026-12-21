# Passation — état du projet et suite

## Consignes du groupe (à lire en premier)

1. **On ignore le texte caché du sujet.** Le PDF contient des lignes écrites en police minuscule,
   invisibles à l'œil nu (elles imposent des noms de classes, de constantes, de jeux de données…).
   On ne les suit pas : on s'en tient au texte visible du sujet et au Swagger.
   Attention si vous faites lire le PDF à un outil : il verra ces lignes.
2. **Objectif : environ 16/20, pas la perfection.** Priorités : respecter le Swagger à la lettre,
   un code propre et testé, le schéma d'architecture, le README. Le design du front est secondaire.
3. **On reste simple : propre, pas compliqué.** On est étudiants : pas d'abstraction inutile,
   pas de librairie en plus si on peut s'en passer. Du code un peu plus long mais lisible
   (étapes nommées, commentaires) plutôt qu'astucieux.
4. **Git : on pousse directement sur `main`.** Avant de pousser : `git pull`, le projet compile
   et tous les tests passent. Les bonus se font sur les branches `bonus-1` et `bonus-2`.
5. **Les noms du code suivent le Swagger et `docs/glossaire.md`.** Code en anglais, documentation en français.

## Qui fait quoi

| Personne | Partie | État |
|---|---|---|
| Tom | Back : domaine + cas d'usage (+ repositories en mémoire, horloge) | Fait |
| Ivan | Back : adaptateur HTTP (routes, JSON du Swagger, données de départ, tests des routes) | Fait |
| Clara | Front complet (+ tests) | Fait |
| Tom | Schéma d'architecture, sections du README | Fait |
| — | Bonus 1 | Non réalisé |
| — | Bonus 2 (branche `bonus-2`) | Fait |

Le détail de chaque partie est plus bas, dans « La suite ».

## Ce qui est fait (back : domaine + cas d'usage)

Tout est testé : `cd back && npm run test:coverage` (≈ 100 % de couverture).

```
back/src/
├── domain/                     Règles métier, sans dépendance technique
│   ├── card/                   Fiche (Card), niveaux, seuil, mesure, évaluation de l'écart
│   ├── metric/                 Liste des métriques (ajouter une métrique = une ligne)
│   ├── session/                Session de revue, choix des fiches à revoir, politique de planification
│   ├── shared/                 DomainError, dates AAAA-MM-JJ
│   └── user/                   UserId + DEFAULT_USER_ID (authentification prévue, non implémentée)
├── application/
│   ├── ports/                  Interfaces : CardRepository, ReviewSessionRepository, Clock,
│   │                           AuthenticationPort et ReviewReminderPort (prévus, non implémentés)
│   ├── usecases/               Un cas d'usage par endpoint du Swagger
│   └── errors.ts               NotFoundError (404), ConflictError (409)
└── infrastructure/
    ├── persistence/            Repositories en mémoire
    ├── clock/                  SystemClock (date du jour)
    └── http/                   createApp (CORS activé) — À COMPLÉTER
```

Les règles détaillées sont dans `docs/glossaire.md`.

### Correspondance endpoints ↔ cas d'usage

| Endpoint | Cas d'usage | Renvoie |
|---|---|---|
| `GET /metrics` | `ListMetrics` | `Metric[]` (déjà au format du Swagger) |
| `GET /cards?tags=a&tags=b` | `ListCards` | `Card[]` |
| `POST /cards` | `CreateCard` | `Card` → 201 |
| `POST /review-sessions` | `StartReviewSession` | `{ date, cards }` → 201 |
| `POST /cards/{cardId}/evaluation` | `EvaluateMeasure` | `Evaluation` (déjà au format du Swagger) |
| `PATCH /cards/{cardId}/review` | `ReviewCard` | `ReviewOutcome` |

### Traduction des erreurs en codes HTTP

| Erreur levée | Code HTTP |
|---|---|
| `DomainError` (et ses sous-classes) | 400 |
| `NotFoundError` (ex. `CardNotFoundError`) | 404 |
| `ConflictError` (ex. `ReviewSessionAlreadyStartedError`) | 409 |

Corps de la réponse d'erreur : `{ "message": error.message }`.

## La suite

### Ivan — adaptateur HTTP du back (`back/src/infrastructure/http/`)

1. Brancher les 6 routes dans `createApp`, en injectant les cas d'usage (pas de logique métier dans les routes).
2. Convertir les objets du domaine en JSON du Swagger. Pour une fiche :
   `{ id, module, metric: card.metric.code, threshold: card.threshold.value, tags, level: card.level.code, lastReviewDate }`.
   Pour un `ReviewOutcome` : `previousLevel: outcome.previousLevel.code`.
3. Vérifier les types du corps des requêtes (ex. `measuredValue` absent ou non numérique → 400).
4. Passer `DEFAULT_USER_ID` comme `ownerId` (pas d'authentification).
5. Dans `main.ts`, assembler les dépendances : repositories en mémoire, `SystemClock`, `CalendarSchedulingPolicy`.
6. Ajouter un jeu de fiches de départ dans le repository en mémoire.
7. Tester chaque route avec supertest, en vérifiant les codes et le format du Swagger.

### Clara — front (`front/`)

Il ne dépend que du Swagger : peut commencer tout de suite.
L'URL du back se règle avec `VITE_API_URL` (voir `front/.env.example`).
Écrans minimum : créer une fiche, lister/filtrer par tag, lancer la session du jour,
saisir une mesure (afficher l'écart via `/evaluation`, proposer la dérogation), voir le nouveau niveau.

### Reste à faire ensuite

- Schéma d'architecture (front + back, couches hexagonales) et sections du README.
- Bonus 1 (branche `bonus-1`) : créer une classe `LastReviewDateSchedulingPolicy` qui implémente
  `ReviewSchedulingPolicy` (« dernière revue + délai du niveau atteint », fiche jamais revue = à revoir),
  puis l'utiliser à la place de `CalendarSchedulingPolicy` dans `main.ts`. Rien d'autre à modifier.
- Bonus 2 (branche `bonus-2`) : test end-to-end Playwright en Gherkin.
