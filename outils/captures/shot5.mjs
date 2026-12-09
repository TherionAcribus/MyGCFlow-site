// Captures 0.0.10 : page Parcours, sur le séjour fictif de make_parcours_gpx.mjs.
// Étapes : import, ui (onglet Données et liste des étapes), play (lecture en pause).
// Réglages par variables d'environnement : THEME, BASEMAP (id de fond de
// carte), PLAY_MS (durée de lecture avant la pause), TAG (suffixe des fichiers).
import { chromium } from 'file:///C:/Users/fabie/Documents/Projets/GCMap/node_modules/playwright/index.mjs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\//, ''));
const OUT = path.join(HERE, 'shots');
const BASE = 'http://127.0.0.1:5021';
const steps = process.argv.slice(2);
const want = (name) => !steps.length || steps.includes(name);
const TAG = process.env.TAG || '';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=swiftshader'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('dialog', (d) => d.accept());
const api = async (method, url, data) => (await page.request.fetch(BASE + url, { method, data })).json();
const app = (body, arg) => page.evaluate(async ({ body, arg }) => {
  const pkg = await import('/static/js/index.js');
  return new Function('pkg', 'arg', body)(pkg, arg);
}, { body, arg });
const snap = () => app('return pkg.getParcoursSnapshot()');

async function closeModals() {
  await page.waitForFunction(() => window.mygcflowFirstUseSettled === true, null, { timeout: 30000 }).catch(() => {});
  await page.evaluate(() => document.querySelectorAll('.modal.show .btn-close').forEach((b) => b.click()));
}
const layout = (name) => page.evaluate((n) => {
  document.activeElement?.blur();
  document.querySelectorAll('.tooltip').forEach((t) => t.remove());
  document.querySelector(`#layoutPresets [data-layout="${n}"]`).click();
}, name);

async function openParcours() {
  await page.goto(BASE + '/parcours', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.mygcflowReady === true, null, { timeout: 60000 });
  await page.waitForFunction(() => window.mygcflowParcoursLoaded === true, null, { timeout: 60000 });
  await closeModals();
  for (let i = 0; i < 60 && (await snap()).status !== 'ready'; i++) await page.waitForTimeout(500);
  if (process.env.THEME) await page.evaluate(async (n) => { await window.profileManager.loadProfile(n); }, process.env.THEME);
  if (process.env.BASEMAP) {
    await page.locator('a[href="#style"]').click();
    await page.evaluate((id) => document.querySelector(`.changeMap#${id}`)?.click(), process.env.BASEMAP);
  }
  if (process.env.FICHE) {
    await page.locator('a[href="#style"]').click();
    await page.locator('a[href="#tabParcoursInfo"]').click();
    if (!(await page.locator('#parcoursInfoOn').isChecked())) await page.locator('#parcoursInfoOn').check();
    await page.locator('#parcoursInfoNear').selectOption(process.env.FICHE);
  }
  await page.locator('a[href="#data"]').click();
}

// Itinéraires réels (FOSSGIS, sans clé) : quelques requêtes pour tout le
// séjour, gardées ensuite dans le cache local du runtime.
if (process.env.ROUTING) {
  await page.request.put(BASE + '/api/settings', { data: { parcours_routing: { enabled: process.env.ROUTING === '1' } } });
}

if (want('import')) {
  const status = await api('GET', '/api/parcours');
  if (status.finds?.first !== '2025-07-12') {
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.mygcflowReady === true, null, { timeout: 60000 });
    await closeModals();
    await page.locator('#file-input').setInputFiles(path.join(HERE, 'demo-parcours.gpx'));
    for (let i = 0; i < 60 && (await api('GET', '/api/parcours')).finds?.first !== '2025-07-12'; i++) await page.waitForTimeout(500);
  }
  const list = await api('GET', '/api/parcours');
  if (!list.parcours.length) {
    await api('POST', '/api/parcours', { name: "Trois jours au lac d'Annecy", date_start: '2025-07-12', date_end: '2025-07-14' });
  }
  console.log('parcours', JSON.stringify((await api('GET', '/api/parcours')).parcours.map((p) => p.name)));
}

if (want('ui')) {
  await openParcours();
  await layout('sidebar');
  await page.mouse.move(700, 450);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: path.join(OUT, `ui-parcours${TAG}.png`) });
}

if (want('play')) {
  await openParcours();
  await layout('map');
  await page.waitForTimeout(1500);
  await page.locator('#btnQuickPreview').click();
  await page.waitForTimeout(Number(process.env.PLAY_MS || 12000));
  await page.locator('#btnQuickPause').click();
  await page.waitForTimeout(800);
  await page.mouse.move(5, 5);
  await page.locator('#mapWithFrames').screenshot({ path: path.join(OUT, `parcours-lecture${TAG}.png`) });
  const s = await snap();
  console.log('play', JSON.stringify({ current: s.playStops?.current, card: s.scene?.cardText }));
  await page.locator('#btnQuickStop').click();
  await page.waitForTimeout(500);
  await layout('sidebar');
}

await browser.close();
