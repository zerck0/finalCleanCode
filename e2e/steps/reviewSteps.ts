import { expect, type Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';

const { Given, When, Then } = createBdd();

/** Élément de liste (fiche) qui affiche le module demandé. */
function cardOf(page: Page, module: string) {
  return page.getByRole('listitem').filter({ hasText: module });
}

async function openTab(page: Page, tabName: string) {
  await page.getByRole('navigation').getByRole('button', { name: tabName }).click();
}

Given("je suis sur l'application de revue de code", async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Revue de code espacée' })).toBeVisible();
});

Given(
  'je crée une fiche pour le module {string} avec la métrique {string} et le seuil {int}',
  async ({ page }, module: string, metricLabel: string, threshold: number) => {
    await openTab(page, 'Fiches');
    await page.getByLabel('Module', { exact: true }).fill(module);

    // Le libellé de l'option contient aussi le sens de comparaison : on retrouve l'option par son texte
    const metricOption = page.locator('#card-metric option', { hasText: metricLabel });
    await page.getByLabel('Métrique').selectOption((await metricOption.getAttribute('value')) ?? '');

    await page.getByLabel('Seuil', { exact: true }).fill(String(threshold));
    await page.getByRole('button', { name: 'Créer la fiche' }).click();

    await expect(cardOf(page, module)).toBeVisible();
  },
);

When('je lance la session de revue du jour', async ({ page }) => {
  await openTab(page, 'Session du jour');
  await page.getByRole('button', { name: 'Lancer la session' }).click();
});

When('je saisis la mesure {int} pour le module {string}', async ({ page }, measure: number, module: string) => {
  await cardOf(page, module).getByLabel('Mesure').fill(String(measure));
});

When('je valide la revue du module {string}', async ({ page }, module: string) => {
  await cardOf(page, module).getByRole('button', { name: 'Valider la revue' }).click();
});

Then(
  'la revue du module {string} indique le passage du {string} au {string}',
  async ({ page }, module: string, previousLevel: string, newLevel: string) => {
    await expect(cardOf(page, module)).toContainText('Revue enregistrée');
    await expect(cardOf(page, module)).toContainText(`${previousLevel} → ${newLevel}`);
  },
);

Then('la fiche du module {string} est au {string}', async ({ page }, module: string, level: string) => {
  await openTab(page, 'Fiches');
  await expect(cardOf(page, module)).toContainText(level);
});
