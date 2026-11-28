// Install prompt for the existing Drop My Song PWA.
// This module never changes payment, karaoke, or request behavior.
const current = new URL(location.href);
// Only the DJ sees the in-app install control; guests and MCs never do.
const isDjPage = /\/dj\.html$/.test(current.pathname);
const isGuestPage = /(?:\/|\/index\.html|\/app\.html)$/.test(current.pathname);
const eventCode = current.searchParams.get('event');
if (isGuestPage && eventCode && /^[a-z0-9][a-z0-9-]{0,100}$/i.test(eventCode)) {
  try { localStorage.setItem('dropmysong_recent_event_slug', eventCode.toLowerCase()); } catch {}
}

const isInstalled = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
const isiOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const language = () => {
  try {
    return localStorage.getItem('dropmysong_language') === 'fr' ||
      (!localStorage.getItem('dropmysong_language') && navigator.language?.toLowerCase().startsWith('fr'))
      ? 'fr' : 'en';
  } catch { return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en'; }
};
let installPrompt = null;
let banner = null;
let modal = null;

function dismissed() {
  try { return sessionStorage.getItem('dropmysong_install_dismissed') === '1'; }
  catch { return false; }
}
function removeBanner() {
  banner?.remove();
  banner = null;
}
function closeModal() {
  modal?.remove();
  modal = null;
}
function showInstructions() {
  if (modal) return;
  const fr = language() === 'fr';
  const instructions = isiOS
    ? (fr
      ? 'Dans Safari, touchez Partager, puis « Sur l’écran d’accueil » et « Ajouter ».'
      : 'In Safari, tap Share, then Add to Home Screen, then Add.')
    : (fr
      ? 'Dans Chrome ou Edge, ouvrez le menu du navigateur et choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».'
      : 'In Chrome or Edge, open the browser menu and choose Install App or Add to Home Screen.');
  modal = document.createElement('div');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', fr ? 'Installer Drop My Song' : 'Install Drop My Song');
  modal.style.cssText = 'position:fixed;inset:0;z-index:100002;display:grid;place-items:center;overflow-y:auto;padding:calc(20px + env(safe-area-inset-top,0px)) calc(20px + env(safe-area-inset-right,0px)) calc(20px + env(safe-area-inset-bottom,0px)) calc(20px + env(safe-area-inset-left,0px));background:rgba(0,0,0,.78);backdrop-filter:blur(8px)';
  const panel = document.createElement('section');
  panel.style.cssText = 'width:min(390px,100%);max-height:calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 40px);overflow-y:auto;padding:24px;background:#0e1725;border:1px solid rgba(0,194,255,.45);border-radius:18px;box-shadow:0 20px 70px #000a;color:#f7f9ff;font:15px/1.6 system-ui,sans-serif';
  const title = document.createElement('h2');
  title.textContent = fr ? 'Installer Drop My Song' : 'Install Drop My Song';
  title.style.cssText = 'margin:0 0 10px;font-size:22px';
  const copy = document.createElement('p');
  copy.textContent = instructions;
  copy.style.cssText = 'margin:0 0 18px;color:#d5e4f2';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = fr ? 'Compris' : 'Got it';
  close.style.cssText = 'width:100%;border:0;border-radius:12px;background:linear-gradient(110deg,#00c2ff,#7b2cff);padding:12px 20px;color:white;font-weight:800;cursor:pointer';
  close.addEventListener('click', closeModal);
  panel.append(title, copy, close);
  modal.appendChild(panel);
  modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  document.body.appendChild(modal);
  close.focus();
}

async function install() {
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = null;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice?.outcome === 'accepted') { removeBanner(); return; }
    } catch (err) {
      console.warn('Installation prompt unavailable:', err);
    }
  }
  showInstructions();
}

function showBanner() {
  const dashboard = document.querySelector('#dashboardView');
  if (!isDjPage || !dashboard || dashboard.classList.contains('hidden') ||
      isInstalled() || banner || dismissed()) return;
  banner = document.createElement('aside');
  banner.id = 'dropmysong-install-banner';
  banner.setAttribute('aria-label', language() === 'fr' ? 'Installer l’application' : 'Install app');
  banner.style.cssText = [
    'position:fixed','right:max(12px,env(safe-area-inset-right))',
    'bottom:max(14px,env(safe-area-inset-bottom))','z-index:9000',
    'display:flex','align-items:center','gap:7px',
    'padding:6px','background:rgba(7,14,26,.97)',
    'border:1px solid rgba(0,194,255,.48)','border-radius:15px',
    'box-shadow:0 8px 32px rgba(0,0,0,.55)',
  ].join(';');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = language() === 'fr' ? '↓ Installer l’appli' : '↓ Install App';
  button.style.cssText = 'border:0;border-radius:10px;background:linear-gradient(115deg,#116de9,#6d2de0);padding:10px 13px;color:#fff;font:800 13px system-ui,sans-serif;cursor:pointer';
  button.addEventListener('click', install);
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = '×';
  dismiss.setAttribute('aria-label', language() === 'fr' ? 'Fermer' : 'Dismiss');
  dismiss.style.cssText = 'border:0;background:transparent;color:#c0d0e5;font-size:21px;line-height:1;min-width:27px;min-height:32px;cursor:pointer';
  dismiss.addEventListener('click', () => {
    try { sessionStorage.setItem('dropmysong_install_dismissed', '1'); } catch {}
    removeBanner();
  });
  banner.append(button, dismiss);
  document.body.appendChild(banner);
}

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  showBanner();
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  removeBanner();
  closeModal();
});
// The DJ dashboard is hidden until sign-in. Wait for it to become visible,
// so the install control is only shown to the signed-in DJ.
function initializeInstallControl() {
  if (!isDjPage) return;
  const dashboard = document.querySelector('#dashboardView');
  if (!dashboard) return;
  const observer = new MutationObserver(() => {
    if (dashboard.classList.contains('hidden')) removeBanner();
    else showBanner();
  });
  observer.observe(dashboard, { attributes: true, attributeFilter: ['class'] });
  showBanner();
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeInstallControl, { once: true });
} else {
  initializeInstallControl();
}
