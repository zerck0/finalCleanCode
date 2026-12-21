# Revue de code espacée

Application qui planifie des revues de code ciblées selon le principe de la répétition espacée.
Projet final du module Clean Code (ESGI).

Contrat d'API : [`docs/swagger.yaml`](docs/swagger.yaml)

## Prérequis

- Node.js 22 ou plus récent
- npm

## Back

```bash
cd back
npm install
npm start               # API sur http://localhost:8080
npm test                # tests
npm run test:coverage   # tests + couverture (rapport HTML dans back/coverage/)
```

## Front

```bash
cd front
npm install
npm run dev             # application sur http://localhost:5173
npm test                # tests
npm run test:coverage   # tests + couverture (rapport HTML dans front/coverage/)
```

Par défaut, le front appelle le back sur `http://localhost:8080`.
Pour le brancher sur un autre back, créer un fichier `front/.env` à partir de `front/.env.example`
et modifier `VITE_API_URL`.

## Test end-to-end (bonus 2)

Le scénario « les fiches conformes passent au niveau supérieur » est écrit en Gherkin
(`e2e/features/fiche-conforme.feature`) et exécuté avec Playwright grâce à `playwright-bdd`.
Les étapes sont codées dans `e2e/steps/reviewSteps.ts`.

```bash
# installer les dépendances du back et du front (voir plus haut), puis :
cd e2e
npm install
npx playwright install chromium   # navigateur utilisé par le test (une seule fois)
npm test                          # démarre le back et le front, puis joue le scénario
```

Les ports 8080 et 5173 doivent être libres : le test démarre lui-même un back et un front neufs,
pour partir des données de départ à chaque exécution.

## Architecture

![Schémas d'architecture](docs/architecture.png)

Source modifiable : [`docs/architecture.excalidraw`](docs/architecture.excalidraw), à ouvrir sur [excalidraw.com](https://excalidraw.com).
Le vocabulaire du domaine est détaillé dans [`docs/glossaire.md`](docs/glossaire.md).

Le fichier contient trois schémas :

1. **Le modèle du domaine** : les agrégats (fiche de revue, session de revue), la métrique, l'utilisateur (prévu) et leurs liens.
2. **L'architecture hexagonale du back** : les couches, les ports entrants et sortants et les adaptateurs.
3. **L'architecture hexagonale du front**, et la communication avec le back.

### Back

Les dépendances vont toujours de l'extérieur vers l'intérieur : le domaine ne connaît ni Express, ni le stockage.

| Couche | Dossier | Responsabilité |
|---|---|---|
| Modèle de domaine | `back/src/domain/card`, `metric`, `session`, `user` | Les règles métier : seuil valide, calcul de l'écart, changement de niveau, une session par jour. Aucune dépendance technique. |
| Services de domaine | `evaluateMeasure`, `selectCardsToReview`, `ReviewSchedulingPolicy` | Les règles qui n'appartiennent pas à une seule entité : la conformité d'une mesure, le choix des fiches à revoir. |
| Application | `back/src/application` | Un cas d'usage par endpoint (`CreateCard`, `ReviewCard`…). Il charge les objets via les ports, appelle le domaine et sauvegarde. |
| Ports | `back/src/application/ports` | Les interfaces vers l'extérieur : `CardRepository`, `ReviewSessionRepository`, `Clock`, `AuthenticationPort` et `ReviewReminderPort` (prévus). |
| Infrastructure | `back/src/infrastructure` | Les adaptateurs : routes Express, repositories en mémoire, horloge système. |

Les dépendances sont assemblées dans `back/src/main.ts`, le seul fichier qui connaît toutes les implémentations.

Exemple du trajet d'une requête `PATCH /cards/{cardId}/review` :

1. La route Express vérifie le format du corps (`validation.ts`).
2. Le cas d'usage `ReviewCard` charge la fiche et la session en cours via les repositories.
3. La session vérifie que la fiche est proposée et pas encore revue (`ReviewSession.recordReview`).
4. La fiche évalue la mesure et change de niveau (`Card.review`).
5. Le cas d'usage sauvegarde la fiche et la session.
6. La route convertit le résultat au format du Swagger (`serializers.ts`).
7. En cas d'erreur, `errorHandler.ts` choisit le code HTTP (voir plus bas).

### Front

Le front suit le même découpage :

| Couche | Dossier | Responsabilité |
|---|---|---|
| Modèle | `front/src/domain` | Les types du Swagger (`models.ts`) et les fonctions d'affichage (`formatters.ts`). |
| Application | `front/src/application` | Le port `ReviewApi` : une méthode par endpoint. Les écrans ne dépendent que de cette interface. |
| Infrastructure | `front/src/infrastructure` | `httpReviewApi` implémente `ReviewApi` avec `fetch`. `apiConfig` lit l'URL du back. |
| Interface | `front/src/ui` | Les composants React : liste et création des fiches, session de revue, saisie des mesures. |

### Communication entre le front et le back

Le front et le back communiquent uniquement en HTTP/JSON, selon le contrat [`docs/swagger.yaml`](docs/swagger.yaml).
Chacun peut donc être remplacé par celui de l'examinateur :

- le back active le CORS pour accepter un front servi depuis une autre origine ;
- le front lit l'URL du back dans `VITE_API_URL`.

## Choix de conception

### Architecture hexagonale et DDD

- **Un domaine indépendant.** Toutes les règles du sujet sont dans `back/src/domain`, testées sans serveur ni base de données.
- **Deux agrégats.**
  - La **fiche** (`Card`) porte les règles de changement de niveau.
  - La **session de revue** (`ReviewSession`) garantit qu'une fiche n'est revue qu'une fois et seulement si elle est proposée.
- **Des objets valeur qui se valident eux-mêmes.** `Threshold` refuse un seuil ≤ 0, `MeasuredValue` une mesure négative, `Level` un niveau inconnu. Un objet invalide ne peut donc pas exister.
- **Un seul langage.** Les noms du code reprennent ceux du Swagger (`Card`, `Level`, `Conformity`, `LEVEL_1`, `CONFORM`…). Il n'y a presque rien à traduire entre le domaine, l'API et le front.

### Principes SOLID

- **Responsabilité unique.** Un cas d'usage par endpoint. Côté HTTP, la validation, la conversion en JSON et la gestion des erreurs sont dans trois fichiers séparés.
- **Ouvert/fermé.**
  - Ajouter une métrique, c'est ajouter son code dans `MetricCode` et une ligne dans `AVAILABLE_METRICS`. Le calcul de conformité ne change pas, car il repose sur le sens de comparaison (`AT_LEAST` / `AT_MOST`).
  - Changer la façon de planifier les revues, c'est écrire une nouvelle `ReviewSchedulingPolicy`, sans toucher au reste.
- **Substitution de Liskov.** Les repositories en mémoire et l'horloge de test (`FixedClock`) remplacent les implémentations réelles sans changer le comportement des cas d'usage.
- **Ségrégation des interfaces.** Les ports sont petits et spécialisés : un par besoin (fiches, sessions, date du jour).
- **Inversion des dépendances.** Les cas d'usage dépendent d'interfaces, jamais d'une implémentation. L'assemblage est fait une seule fois dans `main.ts`.

### Règles métier : nos décisions

- **Planification.** Nous avons implémenté la version de base du sujet : un niveau est revu les jours multiples de son délai, le jour 1 étant celui de la première session de l'utilisateur (`CalendarSchedulingPolicy`).
- **Fiches non évaluées.** Une fiche proposée mais non revue est reproposée à la session suivante, quel que soit son niveau.
- **Mesure égale au seuil.** Elle est conforme.
- **Arrondi de l'écart.** L'écart est arrondi à 6 décimales. Sans cet arrondi, une erreur de calcul des nombres décimaux pourrait faire passer un écart d'exactement 20 % pour un écart majeur.
- **Dérogation.** La fiche est traitée comme conforme, mais la réponse garde l'évaluation réelle de la mesure, pour que l'utilisateur voie l'écart qu'il a accepté.
- **Revues refusées.** Revoir une fiche absente de la session en cours, déjà revue, ou stabilisée est refusé (400). La session en cours est la plus récente de l'utilisateur.
- **Date du jour.** Elle vient du port `Clock`, ce qui permet de tester n'importe quel jour avec une date fixe.

### Gestion des utilisateurs (prévue, non implémentée)

- Chaque fiche et chaque session appartient à un utilisateur (`UserId`). Les repositories filtrent par propriétaire, et la fiche d'un autre utilisateur est traitée comme introuvable (404).
- `AuthenticationPort` décrit comment identifier l'utilisateur connecté. En attendant, la couche HTTP utilise `DEFAULT_USER_ID`.
- `ReviewReminderPort` décrit la notification quotidienne à l'heure choisie par l'utilisateur.
- Brancher l'authentification ne demande que d'implémenter ce port et de remplacer `DEFAULT_USER_ID` dans les routes. Le domaine et les cas d'usage ne changent pas.

### Erreurs

| Erreur | Code HTTP |
|---|---|
| Donnée invalide ou règle métier non respectée (`DomainError`, `InvalidRequestError`) | 400 |
| Fiche introuvable (`NotFoundError`) | 404 |
| Session déjà réalisée ce jour-là (`ConflictError`) | 409 |

Le corps de la réponse est toujours `{ "message": "..." }`.

### Stockage

Les données sont stockées en mémoire, derrière les ports `CardRepository` et `ReviewSessionRepository`.
Un jeu de fiches de départ est chargé au démarrage (`back/src/infrastructure/persistence/seedCards.ts`).
Passer à une vraie base de données ne demande que d'écrire de nouveaux adaptateurs pour ces deux ports.

### Choix techniques

- **TypeScript** des deux côtés, pour un seul langage et des types partagés avec le Swagger.
- **Express** plutôt que NestJS : moins de « magie » (décorateurs, injection automatique), pour que l'architecture hexagonale soit visible dans notre propre code.
- **React + Vite** pour le front, sans travail particulier sur le design.
- **Vitest** pour les tests et la couverture, côté back comme côté front.

### Ce qui n'est pas implémenté

- L'authentification et les notifications : prévues dans l'architecture uniquement, comme demandé.
- Le bonus 1.
