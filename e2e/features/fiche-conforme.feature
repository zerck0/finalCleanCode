# language: fr
Fonctionnalité: Passage au niveau supérieur
  En tant qu'utilisateur connecté,
  je souhaite que les fiches conformes passent au niveau supérieur

  Scénario: Une fiche conforme passe du niveau 1 au niveau 2
    Étant donné que je suis sur l'application de revue de code
    Et que je crée une fiche pour le module "src/payment/PaymentService.ts" avec la métrique "Complexité cyclomatique maximale" et le seuil 10
    Et que la fiche du module "src/payment/PaymentService.ts" est au "Niveau 1"
    Quand je lance la session de revue du jour
    Et que je saisis la mesure 8 pour le module "src/payment/PaymentService.ts"
    Et que je valide la revue du module "src/payment/PaymentService.ts"
    Alors la revue du module "src/payment/PaymentService.ts" indique le passage du "Niveau 1" au "Niveau 2"
    Et la fiche du module "src/payment/PaymentService.ts" est au "Niveau 2"
