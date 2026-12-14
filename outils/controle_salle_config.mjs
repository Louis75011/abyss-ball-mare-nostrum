/* ABYSS BALL: game-specific part of controle_salle.mjs. */
export default {
  url: '/',
  storage: { 'salle_guide_abyss-ball-mare-nostrum': JSON.stringify({ match: 1, duel: 1, gardien: 1 }) },
  // The very first launch shows the game's own founders showcase before the menu: skip it.
  ready: async (page) => {
    try {
      await page.waitForFunction(() => document.readyState === 'complete' && typeof Salle !== 'undefined' && typeof isShown === 'function', null, { timeout: 8000 });
      await page.evaluate(() => { if (isShown('view-intro')) document.getElementById('intro-btn-skip').click(); });
      await page.waitForFunction(() => isShown('view-menu'), null, { timeout: 5000 });
      return true;
    } catch (e) { return false; }
  },
  focusId: () => { const el = document.querySelector('.gp-focus'); return el ? (el.id || el.textContent.trim().slice(0, 20)) : ''; },
  target: 'menu-btn-locker',
  targetEffectLabel: 'le vestiaire s\'ouvre',
  targetEffect: () => isShown('view-locker'),
  states: [
    { name: 'menu', pauseSelectors: ['.sj-fab'], enter: async () => {} },
    { name: 'menu (téléphone 390x844)', viewport: { width: 390, height: 844 }, pauseSelectors: ['.sj-fab'], enter: async () => {} },
    {
      name: 'match',
      pauseSelectors: ['.sj-fab'],
      enter: async (page) => { await page.evaluate(() => window.launchMatch(0, 'friendly')); await page.waitForTimeout(800); }
    }
  ]
};
