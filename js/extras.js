/*
 * ABYSS BALL : Mare Nostrum - compléments de la version en ligne.
 * - Application installable et jouable hors ligne (service worker).
 * - Plein écran : touche F ou bouton ⛶ en bas à droite.
 * - Numéro de version affiché, pour vérifier qu'on joue la dernière mise en ligne.
 * Le moteur (js/jeu.js) n'est pas modifié par ce fichier.
 */
(function () {
  const VERSION = '1.0.0';

  // Service worker : seulement en http(s), pas en ouvrant le fichier directement.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  function toggleFullscreen() {
    const doc = document;
    if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
      const el = doc.documentElement;
      (el.requestFullscreen || el.webkitRequestFullscreen || function () {}).call(el);
    } else {
      (doc.exitFullscreen || doc.webkitExitFullscreen || function () {}).call(doc);
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || e.repeat) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    toggleFullscreen();
  });

  function addCorner() {
    const box = document.createElement('div');
    box.id = 'abyss-corner';
    box.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:60;display:flex;gap:6px;align-items:center;' +
      'font:600 10px Orbitron,sans-serif;color:rgba(241,245,249,.55);pointer-events:none';
    const ver = document.createElement('span');
    ver.textContent = 'v' + VERSION;
    const fs = document.createElement('button');
    fs.type = 'button';
    fs.title = 'Plein écran (touche F)';
    fs.setAttribute('aria-label', 'Plein écran');
    fs.textContent = '⛶';
    fs.style.cssText = 'pointer-events:auto;cursor:pointer;width:30px;height:30px;border-radius:8px;' +
      'border:1px solid rgba(56,189,248,.45);background:rgba(7,19,38,.75);color:#F3AF21;font-size:15px';
    fs.addEventListener('click', toggleFullscreen);
    // Pas de bouton plein écran sur iPhone (API absente) : la version reste affichée.
    if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) fs.style.display = 'none';
    box.append(ver, fs);
    document.body.appendChild(box);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addCorner);
  else addCorner();

  window.ABYSS_VERSION = VERSION;
})();
