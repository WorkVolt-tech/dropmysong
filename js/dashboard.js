import { supabase } from './supabaseClient.js';
import { karaokeSuggestions } from './karaokeSuggestions.js';
import { ETRANSFER_EMAIL, SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { appBaseUrl, buildGuestUrl, escapeHtml, relativeTime, slugify } from './common.js';
import { applyTranslations, getLanguage, initI18n, t } from './i18n.js';
import { hydrateLinkPreviews } from './linkPreview.js';

const loginView = document.querySelector('#loginView');
const dashboardView = document.querySelector('#dashboardView');
const loginForm = document.querySelector('#loginForm');
const loginNotice = document.querySelector('#loginNotice');
const dashboardNotice = document.querySelector('#dashboardNotice');
const logoutButton = document.querySelector('#logoutButton');
const dashboardTitle = document.querySelector('#dashboardTitle');
const requestList = document.querySelector('#requestList');
const requestSearch = document.querySelector('#requestSearch');
const statusFilter = document.querySelector('#statusFilter');
const karaokeList = document.querySelector('#karaokeList');
const karaokeSearch = document.querySelector('#karaokeSearch');
const karaokeStatusFilter = document.querySelector('#karaokeStatusFilter');
const requestCount = document.querySelector('#requestCount');
const songRequestNotification = document.querySelector('#songRequestNotification');
const karaokeRequestNotification = document.querySelector('#karaokeRequestNotification');
const activeEventName = document.querySelector('#activeEventName');
const requestsToggle = document.querySelector('#requestsToggle');
const karaokeToggle = document.querySelector('#karaokeToggle');
const tipsToggle = document.querySelector('#tipsToggle');
const tipsRequiredToggle = document.querySelector('#tipsRequiredToggle');
const tipsRequiredToggleCard = document.querySelector('#tipsRequiredToggleCard');
const requireTipSettingRow = document.querySelector('#requireTipSettingRow');
const nowPlayingTitle = document.querySelector('#nowPlayingTitle');
const nowPlayingArtist = document.querySelector('#nowPlayingArtist');
const nextUpList = document.querySelector('#nextUpList');
const nextUpCount = document.querySelector('#nextUpCount');
const karaokeReadyList = document.querySelector('#karaokeReadyList');
const karaokeNextList = document.querySelector('#karaokeNextList');
const karaokeNextCount = document.querySelector('#karaokeNextCount');
const eventLinkBox = document.querySelector('#eventLinkBox');
const karaokeLinkBox = document.querySelector('#karaokeLinkBox');
const copyEventLink = document.querySelector('#copyEventLink');
const copyKaraokeLink = document.querySelector('#copyKaraokeLink');
const songQr = document.querySelector('#songQr');
const karaokeQr = document.querySelector('#karaokeQr');
const playedList = document.querySelector('#playedList');
const playedCount = document.querySelector('#playedCount');
const karaokePlayedList = document.querySelector('#karaokePlayedList');
const karaokePlayedCount = document.querySelector('#karaokePlayedCount');
const openKaraokePlayer = document.querySelector('#openKaraokePlayer');
const copyTvDownloaderCode = document.querySelector('#copyTvDownloaderCode');
const karaokeTvPairCode = document.querySelector('#karaokeTvPairCode');
const karaokeTvPairButton = document.querySelector('#karaokeTvPairButton');
const karaokeTvPairNotice = document.querySelector('#karaokeTvPairNotice');
const karaokeTvConnection = document.querySelector('#karaokeTvConnection');
const karaokeTvConnectionText = document.querySelector('#karaokeTvConnectionText');
const karaokeControlSinger = document.querySelector('#karaokeControlSinger');
const karaokeControlSong = document.querySelector('#karaokeControlSong');
const karaokePlayControl = document.querySelector('#karaokePlayControl');
const karaokePauseControl = document.querySelector('#karaokePauseControl');
const karaokeRestartControl = document.querySelector('#karaokeRestartControl');
const karaokeStopControl = document.querySelector('#karaokeStopControl');
const karaokeNextSingerControl = document.querySelector('#karaokeNextSingerControl');
const karaokePreflightQueued = document.querySelector('#karaokePreflightQueued');
const karaokePreflightReady = document.querySelector('#karaokePreflightReady');
const karaokePreflightMissing = document.querySelector('#karaokePreflightMissing');
const karaokePreflightStatus = document.querySelector('#karaokePreflightStatus');
const karaokePreflightCheck = document.querySelector('#karaokePreflightCheck');
const karaokeCatalogCount = document.querySelector('#karaokeCatalogCount');
const karaokeCatalogAdminList = document.querySelector('#karaokeCatalogAdminList');
const karaokeCatalogAddForm = document.querySelector('#karaokeCatalogAddForm');
const karaokeCatalogArtist = document.querySelector('#karaokeCatalogArtist');
const karaokeCatalogSong = document.querySelector('#karaokeCatalogSong');
const karaokeCatalogVideo = document.querySelector('#karaokeCatalogVideo');
const karaokeCatalogAddButton = document.querySelector('#karaokeCatalogAddButton');
const karaokeCatalogNotice = document.querySelector('#karaokeCatalogNotice');
const youtubeSearchModal = document.querySelector('#youtubeSearchModal');
const closeYoutubeSearch = document.querySelector('#closeYoutubeSearch');
const youtubeSearchRequest = document.querySelector('#youtubeSearchRequest');
const youtubeSearchForm = document.querySelector('#youtubeSearchForm');
const youtubeSearchQuery = document.querySelector('#youtubeSearchQuery');
const youtubeSearchSubmit = document.querySelector('#youtubeSearchSubmit');
const youtubeSearchNotice = document.querySelector('#youtubeSearchNotice');
const youtubeSearchResults = document.querySelector('#youtubeSearchResults');
const eventForm = document.querySelector('#eventForm');
const eventsList = document.querySelector('#eventsList');
const paymentSettingsForm = document.querySelector('#paymentSettingsForm');
const paymentSettingsEventName = document.querySelector('#paymentSettingsEventName');
const requireTipSetting = document.querySelector('#requireTipSetting');
const tipOptionInputs = [...document.querySelectorAll('.tip-option-input')];
const paypalConfiguredValue = document.querySelector('#paypalConfiguredValue');
const etransferConfiguredValue = document.querySelector('#etransferConfiguredValue');
const hostAccessEventName = document.querySelector('#hostAccessEventName');
const generateHostQr = document.querySelector('#generateHostQr');
const regenerateHostQr = document.querySelector('#regenerateHostQr');
const copyHostInviteLink = document.querySelector('#copyHostInviteLink');
const hostInviteQrWrap = document.querySelector('#hostInviteQrWrap');
const hostInviteQr = document.querySelector('#hostInviteQr');
const hostInviteLink = document.querySelector('#hostInviteLink');
const qrModal = document.querySelector('#qrModal');
const closeQrModal = document.querySelector('#closeQrModal');
const qrModalEventName = document.querySelector('#qrModalEventName');
const qrModalCode = document.querySelector('#qrModalCode');
const qrModalLink = document.querySelector('#qrModalLink');
const qrInactiveWarning = document.querySelector('#qrInactiveWarning');
const copyQrModalLink = document.querySelector('#copyQrModalLink');
const analyticsEventSelect = document.querySelector('#analyticsEventSelect');
const exportAnalyticsCsv = document.querySelector('#exportAnalyticsCsv');
const analyticsEmpty = document.querySelector('#analyticsEmpty');
const analyticsContent = document.querySelector('#analyticsContent');
const analyticsTotalRequests = document.querySelector('#analyticsTotalRequests');
const analyticsTotalBreakdown = document.querySelector('#analyticsTotalBreakdown');
const analyticsPlayed = document.querySelector('#analyticsPlayed');
const analyticsCompletionRate = document.querySelector('#analyticsCompletionRate');
const analyticsConfirmedTips = document.querySelector('#analyticsConfirmedTips');
const analyticsPendingTips = document.querySelector('#analyticsPendingTips');
const analyticsRejected = document.querySelector('#analyticsRejected');
const analyticsRejectedBreakdown = document.querySelector('#analyticsRejectedBreakdown');
const analyticsTrackCount = document.querySelector('#analyticsTrackCount');
const analyticsTopTracks = document.querySelector('#analyticsTopTracks');
const analyticsArtistCount = document.querySelector('#analyticsArtistCount');
const analyticsTopArtists = document.querySelector('#analyticsTopArtists');
const analyticsStatusMix = document.querySelector('#analyticsStatusMix');
const analyticsRecentPlayed = document.querySelector('#analyticsRecentPlayed');
const archivedEventCount = document.querySelector('#archivedEventCount');
const archivedEventsList = document.querySelector('#archivedEventsList');

let session = null;
let events = [];
let activeEvent = null;
let requests = [];
let realtimeChannel = null;
let karaokeRemoteChannel = null;
let karaokeRemoteReady = false;
let karaokeTvLastSeen = 0;
let karaokeTvConnectionTimer = null;
let karaokeControlRetryTimer = null;
let pendingRemoteControl = null;
let persistedControlQueue = Promise.resolve();
let lastControlSentAt = 0;
let currentTab = 'queue';
let modalEvent = null;
let noticeTimer = null;
let hostInviteUrl = '';
let hostInviteEventId = null;
let queueReorderInProgress = false;
let analyticsEventId = null;
let analyticsRows = [];
let archiveSupported = true;
let activeYoutubeRequestId = null;
let karaokePreflightIssues = new Map();
let karaokePreflightRunning = false;
let approvedSongCatalog = [];
let catalogSaving = false;
const karaokeControlChannel = 'BroadcastChannel' in window ? new BroadcastChannel('dropmysong-karaoke-control') : null;

initI18n();

function showLoginNotice(text, type = 'error') {
  loginNotice.textContent = text;
  loginNotice.className = `notice ${type}`;
}

function showDashboardNotice(text, type = '') {
  if (noticeTimer) clearTimeout(noticeTimer);
  dashboardNotice.textContent = text;
  dashboardNotice.className = `notice ${type}`.trim();
  dashboardNotice.classList.remove('hidden');
  noticeTimer = setTimeout(() => dashboardNotice.classList.add('hidden'), 3500);
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginNotice.classList.add('hidden');
  const email = document.querySelector('#loginEmail').value.trim();
  const password = document.querySelector('#loginPassword').value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return showLoginNotice(error.message);
  session = data.session;
  await enterDashboard();
});

logoutButton.addEventListener('click', async () => {
  await supabase.auth.signOut();
  location.reload();
});

async function enterDashboard() {
  loginView.classList.add('hidden');
  dashboardView.classList.remove('hidden');
  await loadEvents();
  void loadApprovedSongCatalog();
  setTab(currentTab);
}

async function loadEvents(preferredEventId = null) {
  const { data, error } = await supabase.from('events').select('*').order('created_at', { ascending: false });
  if (error) {
    showDashboardNotice(error.message, 'error');
    return;
  }
  events = data || [];
  archiveSupported = !events.length || Object.prototype.hasOwnProperty.call(events[0], 'archived_at');

  const availableEvents = events.filter(item => !item.archived_at);
  const preferred = preferredEventId ? availableEvents.find(item => item.id === preferredEventId) : null;
  const target = preferred
    || availableEvents.find(item => item.id === activeEvent?.id)
    || availableEvents.find(item => item.is_active)
    || availableEvents[0]
    || null;

  renderEvents();
  renderAnalyticsEventOptions();
  renderArchivedEvents();
  await activateEvent(target?.id || null);
}

async function activateEvent(eventId) {
  activeEvent = events.find(item => item.id === eventId) || null;
  renderEvents();

  if (!activeEvent) {
    requests = [];
    activeEventName.textContent = t('dashboard.noActiveEvent');
    requestList.innerHTML = `<div class="empty-state">${escapeHtml(t('dashboard.createToStart'))}</div>`;
    karaokeList.innerHTML = `<div class="empty-state">${escapeHtml(t('dashboard.createToStart'))}</div>`;
    eventLinkBox.textContent = t('dashboard.createOrSelect');
    karaokeLinkBox.textContent = t('dashboard.createOrSelect');
    requestsToggle.checked = false;
    karaokeToggle.checked = false;
    tipsToggle.checked = false;
    tipsRequiredToggle.checked = false;
    syncPaymentSettingsForm();
    clearHostInviteQr();
    syncHostAccessPanel();
    teardownRealtime();
    clearQr(songQr);
    clearQr(karaokeQr);
    renderAll();
    return;
  }

  activeEventName.textContent = `${activeEvent.name}${activeEvent.is_active ? '' : ` · ${t('dashboard.inactive')}`}`;
  requestsToggle.checked = !!activeEvent.requests_enabled;
  karaokeToggle.checked = activeEvent.karaoke_enabled !== false;
  tipsToggle.checked = activeEvent.tips_visible !== false;
  tipsRequiredToggle.checked = !!activeEvent.tips_enabled;
  syncPaymentSettingsForm();
  clearHostInviteQr();
  syncHostAccessPanel();
  renderEventLinksAndQr();
  await loadRequests();
  subscribeToRequests();
  subscribeKaraokeRemoteControl();
}

async function openEvent(eventId) {
  await activateEvent(eventId);
  setTab('queue');
  showDashboardNotice(t('dashboard.eventOpened'), 'success');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadRequests() {
  if (!activeEvent) return;
  const { data, error } = await supabase
    .from('song_requests')
    .select('*')
    .eq('event_id', activeEvent.id)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) {
    showDashboardNotice(error.message, 'error');
    return;
  }
  requests = (data || []).map(row => ({ ...row, request_type: row.request_type || 'song' }));
  if (currentTab === 'analytics' && analyticsEventId === activeEvent.id) {
    analyticsRows = [...requests];
    renderAnalytics();
  }
  renderAll();
}

// Realtime is the primary update path. Polling catches dropped connections so
// the notification counts still update without a manual refresh.
let requestBadgeRefreshTimer = null;
function ensureRequestBadgeRefresh() {
  if (requestBadgeRefreshTimer) clearInterval(requestBadgeRefreshTimer);
  requestBadgeRefreshTimer = setInterval(() => {
    if (activeEvent && !document.hidden && !queueReorderInProgress) loadRequests();
  }, 10000);
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && activeEvent && !queueReorderInProgress) loadRequests();
});

function subscribeToRequests() {
  teardownRealtime();
  ensureRequestBadgeRefresh();
  if (!activeEvent) return;
  realtimeChannel = supabase
    .channel(`dropmysong-dashboard-${activeEvent.id}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'song_requests',
      filter: `event_id=eq.${activeEvent.id}`,
    }, () => {
      if (queueReorderInProgress) {
        return;
      }
      loadRequests();
    })
    .subscribe();
}

function setKaraokeTvConnection(connected, playbackState = '') {
  if (!karaokeTvConnection || !karaokeTvConnectionText) return;
  karaokeTvConnection.classList.toggle('connected', connected);
  karaokeTvConnection.classList.toggle('disconnected', !connected);
  const fr = getLanguage() === 'fr';
  const states = {
    playing: fr ? 'TV connectée · karaoké en lecture' : 'TV connected · karaoke playing',
    blocked: fr ? 'TV connectée · lecture automatique bloquée' : 'TV connected · browser blocked autoplay',
    fallback: fr ? 'TV connectée · vidéo YouTube bloquée' : 'TV connected · YouTube video blocked',
    starting: fr ? 'TV connectée · démarrage en cours' : 'TV connected · starting playback',
    ready: fr ? 'TV connectée · chanteur prêt' : 'TV connected · singer ready',
    paused: fr ? 'TV connectée · en pause' : 'TV connected · paused',
  };
  karaokeTvConnectionText.textContent = connected
    ? (states[playbackState] || t('dashboard.karaokeTvConnected'))
    : t('dashboard.karaokeTvDisconnected');
}

function markKaraokeTvSeen(status = {}) {
  if (pendingRemoteControl && status.control_ack?.request_id === pendingRemoteControl.request_id &&
      status.control_ack?.sent_at === pendingRemoteControl.sent_at &&
      status.control_ack?.action === pendingRemoteControl.action) {
    clearInterval(karaokeControlRetryTimer);
    pendingRemoteControl = null;
  }
  karaokeTvLastSeen = Date.now();
  setKaraokeTvConnection(true, status.playback_state || '');
}

function subscribeKaraokeRemoteControl() {
  clearInterval(karaokeControlRetryTimer);
  pendingRemoteControl = null;
  if (karaokeRemoteChannel) supabase.removeChannel(karaokeRemoteChannel);
  karaokeRemoteChannel = null;
  karaokeRemoteReady = false;
  karaokeTvLastSeen = 0;
  setKaraokeTvConnection(false);

  if (!activeEvent) return;

  karaokeRemoteChannel = supabase
    .channel(`dropmysong-karaoke-remote-${activeEvent.id}`)
    .on('broadcast', { event: 'karaoke-tv-heartbeat' }, payload => {
      if (payload?.payload?.event_id !== activeEvent?.id) return;
      markKaraokeTvSeen(payload.payload);
    })
    .subscribe(status => {
      karaokeRemoteReady = status === 'SUBSCRIBED';
      if (karaokeRemoteReady) {
        karaokeRemoteChannel.send({
          type: 'broadcast',
          event: 'karaoke-tv-ping',
          payload: { event_id: activeEvent.id, sent_at: Date.now() },
        }).catch(() => {});
      }
    });

  if (karaokeTvConnectionTimer) clearInterval(karaokeTvConnectionTimer);
  karaokeTvConnectionTimer = setInterval(() => {
    if (!karaokeTvLastSeen || Date.now() - karaokeTvLastSeen > 12000) {
      setKaraokeTvConnection(false);
    }
  }, 3000);
}

function teardownRealtime() {
  clearInterval(karaokeControlRetryTimer);
  pendingRemoteControl = null;
  if (requestBadgeRefreshTimer) clearInterval(requestBadgeRefreshTimer);
  requestBadgeRefreshTimer = null;
  if (realtimeChannel) supabase.removeChannel(realtimeChannel);
  if (karaokeRemoteChannel) supabase.removeChannel(karaokeRemoteChannel);
  realtimeChannel = null;
  karaokeRemoteChannel = null;
  karaokeRemoteReady = false;
  karaokeTvLastSeen = 0;
  if (karaokeTvConnectionTimer) clearInterval(karaokeTvConnectionTimer);
  karaokeTvConnectionTimer = null;
  setKaraokeTvConnection(false);
}

function songRequests() {
  return requests.filter(row => row.request_type !== 'karaoke');
}

function karaokeRequests() {
  return requests.filter(row => row.request_type === 'karaoke');
}

function activeCount(rows) {
  return rows.filter(row => ['pending', 'accepted', 'playing', 'cant_find'].includes(row.status)).length;
}

function updateRequestNotifications() {
  const pending = status => status === 'pending' || status === 'cant_find';
  const songNew = songRequests().filter(row => pending(row.status)).length;
  const karaokeNew = karaokeRequests().filter(row => pending(row.status)).length;
  for (const [element, count, kind] of [
    [songRequestNotification, songNew, 'song'],
    [karaokeRequestNotification, karaokeNew, 'karaoke'],
  ]) {
    if (!element) continue;
    element.textContent = count > 99 ? '99+' : String(count);
    element.classList.toggle('hidden', count === 0);
    element.setAttribute('aria-label', count + ' new ' + kind + ' requests');
  }
}

function renderAll() {
  updateRequestNotifications();
  renderSongRequests();
  renderKaraokeRequests();
  renderSongSideRail();
  renderKaraokeSideRail();
  renderKaraokePreflight();
  renderHistory();
  updateDashboardHeader();
  if (currentTab === 'analytics') {
    renderAnalyticsEventOptions();
    loadAnalytics(analyticsEventSelect.value || analyticsEventId || activeEvent?.id || events[0]?.id || null);
  }
}

function filterRows(rows, query, filter) {
  const q = query.trim().toLowerCase();
  const activeStatuses = new Set(['pending', 'accepted', 'playing', 'cant_find']);
  return rows.filter(row => {
    const statusOk = filter === 'all' || (filter === 'active' ? activeStatuses.has(row.status) : row.status === filter);
    const haystack = `${row.artist} ${row.song} ${row.requester_name || ''}`.toLowerCase();
    return statusOk && (!q || haystack.includes(q));
  });
}

function renderSongRequests() {
  const rows = songRequests();
  const list = filterRows(rows, requestSearch.value, statusFilter.value);
  if (!list.length) {
    requestList.innerHTML = `<div class="empty-state">${escapeHtml(t('dashboard.noMatches'))}</div>`;
    return;
  }
  const canReorder = !requestSearch.value.trim() && statusFilter.value === 'active';
  requestList.innerHTML = list.map((row, index) => requestCard(row, index, 'song', canReorder)).join('');
  bindRequestActions(requestList, 'song', canReorder);
  hydrateLinkPreviews(requestList, { compact: true, openLabel: t('dashboard.openSongLink') });
}

function renderKaraokeRequests() {
  const rows = karaokeRequests();
  const list = filterRows(rows, karaokeSearch.value, karaokeStatusFilter.value);
  if (!list.length) {
    karaokeList.innerHTML = `<div class="empty-state">${escapeHtml(t('dashboard.noKaraokeMatches'))}</div>`;
    return;
  }
  const canReorder = !karaokeSearch.value.trim() && karaokeStatusFilter.value === 'active';
  karaokeList.innerHTML = list.map((row, index) => requestCard(row, index, 'karaoke', canReorder)).join('');
  bindRequestActions(karaokeList, 'karaoke', canReorder);
  hydrateLinkPreviews(karaokeList, { compact: true, openLabel: t('dashboard.openSongLink') });
}

function bindRequestActions(container, type, canReorder = false) {
  container.querySelectorAll('[data-action]').forEach(button => {
    button.addEventListener('click', () => updateStatus(button.dataset.id, button.dataset.action));
  });
  container.querySelectorAll('[data-youtube-search]').forEach(button => {
    button.addEventListener('click', () => searchYoutubeKaraoke(button.dataset.youtubeSearch));
  });
  container.querySelectorAll('[data-karaoke-video]').forEach(button => {
    button.addEventListener('click', () => setKaraokeVideo(button.dataset.karaokeVideo));
  });
  container.querySelectorAll('[data-youtube-recheck]').forEach(button => {
    button.addEventListener('click', () => recheckKaraokeVideo(button.dataset.youtubeRecheck));
  });
  container.querySelectorAll('[data-karaoke-catalog-approve]').forEach(button => {
    button.addEventListener('click', () => approveRequestForCatalog(button.dataset.karaokeCatalogApprove, button));
  });
  container.querySelectorAll('[data-karaoke-play]').forEach(button => {
    button.addEventListener('click', () => sendKaraokeControl('play', button.dataset.karaokePlay));
  });
  container.querySelectorAll('[data-karaoke-recall]').forEach(button => {
    button.addEventListener('click', () => recallSinger(button.dataset.karaokeRecall));
  });
  container.querySelectorAll('[data-karaoke-skip]').forEach(button => {
    button.addEventListener('click', () => moveSingerToEnd(button.dataset.karaokeSkip, false));
  });
  container.querySelectorAll('[data-karaoke-noshow]').forEach(button => {
    button.addEventListener('click', () => moveSingerToEnd(button.dataset.karaokeNoshow, true));
  });
  container.querySelectorAll('[data-confirm-payment]').forEach(button => {
    button.addEventListener('click', () => confirmPayment(button.dataset.confirmPayment));
  });
  container.querySelectorAll('[data-move-request]').forEach(button => {
    button.addEventListener('click', () => moveRequest(button.dataset.id, type, Number(button.dataset.moveRequest)));
  });
  if (canReorder) enableDragReordering(container, type);
}

function youtubeVideoId(value = '') {
  const raw = String(value || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;

  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] || '';
    if (!['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) return '';
    if (url.pathname === '/watch') return url.searchParams.get('v') || '';
    const parts = url.pathname.split('/').filter(Boolean);
    if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) return parts[1] || '';
    return '';
  } catch {
    return '';
  }
}

function canonicalYoutubeUrl(value = '') {
  const videoId = youtubeVideoId(value);
  return videoId ? `https://www.youtube.com/watch?v=${videoId}` : '';
}

function showYoutubeSearchNotice(text, type = 'error') {
  youtubeSearchNotice.textContent = text;
  youtubeSearchNotice.className = `notice ${type}`;
}

function clearYoutubeSearchNotice() {
  youtubeSearchNotice.classList.add('hidden');
  youtubeSearchNotice.textContent = '';
}

function closeYoutubeSearchModal() {
  youtubeSearchModal.classList.add('hidden');
  youtubeSearchResults.innerHTML = '';
  clearYoutubeSearchNotice();
  activeYoutubeRequestId = null;
}

function formatYoutubeDuration(iso = '') {
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return '';
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  const mm = hours ? String(minutes).padStart(2, '0') : String(minutes);
  const ss = String(seconds).padStart(2, '0');
  return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

function renderYoutubeResults(results = []) {
  if (!results.length) {
    const emptyMessage = getLanguage() === 'fr'
      ? 'Aucune version karaoké trouvée. Essayez un autre artiste ou titre.'
      : 'No karaoke versions found. Try another artist or song title.';
    youtubeSearchResults.innerHTML = `<div class="empty-state">${escapeHtml(emptyMessage)}</div>`;
    return;
  }

  youtubeSearchResults.innerHTML = results.map(item => {
    const duration = formatYoutubeDuration(item.duration);
    return `
      <article class="youtube-result-card" data-youtube-result="${escapeHtml(item.video_id)}">
        <button class="youtube-result-thumb" type="button" data-youtube-preview="${escapeHtml(item.video_id)}" aria-label="${escapeHtml(t('dashboard.previewYoutube'))}">
          <img src="${escapeHtml(item.thumbnail || '')}" alt="" loading="lazy" />
          <span>▶</span>
          ${duration ? `<small>${escapeHtml(duration)}</small>` : ''}
        </button>
        <div class="youtube-result-copy">
          <div class="youtube-result-badges">
            <span class="request-meta-chip confirmed">✓ ${escapeHtml(t('dashboard.youtubeValidated'))}</span>
          </div>
          <h3>${escapeHtml(item.title || 'YouTube karaoke')}</h3>
          <p class="muted">${escapeHtml(item.channel || 'YouTube')}</p>
          <div class="youtube-result-actions">
            <button class="action-button" type="button" data-youtube-preview="${escapeHtml(item.video_id)}">▶ ${escapeHtml(t('dashboard.previewYoutube'))}</button>
            <button class="action-button primary" type="button" data-youtube-use="${escapeHtml(item.url)}">${escapeHtml(t('dashboard.useThisVersion'))}</button>
          </div>
          <div class="youtube-result-preview hidden" data-youtube-preview-slot="${escapeHtml(item.video_id)}"></div>
        </div>
      </article>`;
  }).join('');

  youtubeSearchResults.querySelectorAll('[data-youtube-preview]').forEach(button => {
    button.addEventListener('click', () => {
      const videoId = button.dataset.youtubePreview;
      const slot = youtubeSearchResults.querySelector(`[data-youtube-preview-slot="${CSS.escape(videoId)}"]`);
      if (!slot) return;
      const alreadyOpen = !slot.classList.contains('hidden');
      youtubeSearchResults.querySelectorAll('.youtube-result-preview').forEach(item => {
        item.classList.add('hidden');
        item.innerHTML = '';
      });
      if (alreadyOpen) return;
      slot.innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(videoId)}?rel=0&playsinline=1" title="YouTube karaoke preview" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
      slot.classList.remove('hidden');
    });
  });

  youtubeSearchResults.querySelectorAll('[data-youtube-use]').forEach(button => {
    button.addEventListener('click', async () => {
      if (!activeYoutubeRequestId) return;
      button.disabled = true;
      const saved = await saveKaraokeVideo(activeYoutubeRequestId, button.dataset.youtubeUse);
      if (saved) closeYoutubeSearchModal();
      else button.disabled = false;
    });
  });
}

const YOUTUBE_CACHE_KEY = 'dropmysong-youtube-cache-v2-karaoke-only';
const YOUTUBE_CACHE_TTL = 24 * 60 * 60 * 1000;
const YOUTUBE_CACHE_MAX = 80;

function youtubeCacheRead() {
  try {
    const parsed = JSON.parse(localStorage.getItem(YOUTUBE_CACHE_KEY) || '{}');
    const now = Date.now();
    const entries = Object.entries(parsed)
      .filter(([, value]) => value && Number(value.expires_at || 0) > now)
      .sort((a, b) => Number(b[1].saved_at || 0) - Number(a[1].saved_at || 0))
      .slice(0, YOUTUBE_CACHE_MAX);
    const clean = Object.fromEntries(entries);
    localStorage.setItem(YOUTUBE_CACHE_KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return {};
  }
}

function youtubeCacheWrite(cache) {
  try {
    const entries = Object.entries(cache)
      .sort((a, b) => Number(b[1].saved_at || 0) - Number(a[1].saved_at || 0))
      .slice(0, YOUTUBE_CACHE_MAX);
    localStorage.setItem(YOUTUBE_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {}
}

function youtubeSearchCacheKey(query) {
  return `search:${query.trim().toLowerCase().replace(/\s+/g, ' ')}`;
}

function youtubeValidationCacheKey(videoId) {
  return `video:${videoId}`;
}

async function runYoutubeSearch(query) {
  clearYoutubeSearchNotice();

  const cacheKey = youtubeSearchCacheKey(query);
  const cache = youtubeCacheRead();
  const cached = cache[cacheKey];
  if (cached?.results) {
    renderYoutubeResults(cached.results);
    showYoutubeSearchNotice(t('dashboard.youtubeCachedResults'), 'success');
    return;
  }

  youtubeSearchResults.innerHTML = `<div class="youtube-search-loading">${escapeHtml(t('dashboard.youtubeSearching'))}</div>`;
  youtubeSearchSubmit.disabled = true;

  const { data, error } = await supabase.functions.invoke('youtube-search', {
    body: { action: 'search', query },
  });

  youtubeSearchSubmit.disabled = false;

  if (error || !data) {
    youtubeSearchResults.innerHTML = '';
    showYoutubeSearchNotice(error?.message || t('dashboard.youtubeSearchFailed'), 'error');
    return;
  }
  if (data.error || data.karaoke_only !== true) {
    youtubeSearchResults.innerHTML = '';
    showYoutubeSearchNotice(data.error || t('dashboard.youtubeSearchFailed'), 'error');
    return;
  }

  const results = data.results || [];
  cache[cacheKey] = {
    results,
    saved_at: Date.now(),
    expires_at: Date.now() + YOUTUBE_CACHE_TTL,
  };
  youtubeCacheWrite(cache);
  renderYoutubeResults(results);
}

function searchYoutubeKaraoke(id) {
  const row = requests.find(item => item.id === id);
  if (!row) return;

  activeYoutubeRequestId = id;
  const query = `${row.artist} ${row.song} karaoke`.trim();
  youtubeSearchRequest.textContent = `${row.requester_name || t('request.singer')} · ${row.artist} — ${row.song}`;
  youtubeSearchQuery.value = query;
  youtubeSearchResults.innerHTML = '';
  clearYoutubeSearchNotice();
  youtubeSearchModal.classList.remove('hidden');
  youtubeSearchQuery.focus();
  runYoutubeSearch(query);
}

async function validateYoutubeVideo(url, force = false) {
  const videoId = youtubeVideoId(url);
  if (!videoId) return { valid: false, error: t('dashboard.youtubeUrlInvalid') };

  const cacheKey = youtubeValidationCacheKey(videoId);
  const cache = youtubeCacheRead();
  const cached = cache[cacheKey];
  if (!force && cached?.validation) return cached.validation;

  const { data, error } = await supabase.functions.invoke('youtube-search', {
    body: { action: 'validate', video_id: videoId },
  });

  if (error || !data) {
    return { valid: false, error: error?.message || t('dashboard.youtubeValidationFailed') };
  }
  if (!data.valid) {
    return { valid: false, error: data.error || t('dashboard.youtubeUnavailableManual') };
  }

  const validation = {
    valid: true,
    embeddable: data.embeddable !== false,
    video: data.video,
  };
  cache[cacheKey] = {
    validation,
    saved_at: Date.now(),
    expires_at: Date.now() + YOUTUBE_CACHE_TTL,
  };
  youtubeCacheWrite(cache);
  return validation;
}


function catalogNotice(text, error = false) {
  if (!karaokeCatalogNotice) return;
  karaokeCatalogNotice.textContent = text;
  karaokeCatalogNotice.style.color = error ? '#ffabb9' : '#b3e9df';
}

function renderApprovedSongCatalog() {
  if (!karaokeCatalogAdminList) return;
  karaokeCatalogCount.textContent = String(approvedSongCatalog.length);
  if (!approvedSongCatalog.length) {
    karaokeCatalogAdminList.innerHTML = '<p class="muted">No approved songs yet. Add a verified karaoke video above or approve one from a request.</p>';
    return;
  }
  const ordered = [...approvedSongCatalog].sort((a, b) =>
    a.artist.localeCompare(b.artist) || a.song.localeCompare(b.song));
  karaokeCatalogAdminList.innerHTML = ordered.map(row => `
    <div class="karaoke-catalog-admin-song">
      <span>
        <strong>${escapeHtml(row.song)}</strong>
        <small>${escapeHtml(row.artist)}</small>
      </span>
      <button type="button" data-karaoke-catalog-remove="${escapeHtml(row.id)}"
          aria-label="Remove ${escapeHtml(row.song)} from guest song list">Remove</button>
    </div>`).join('');
}

async function loadApprovedSongCatalog() {
  if (!session?.user?.id) return;
  const { data, error } = await supabase.from('dropmysong_karaoke_catalog')
    .select('id,artist,song,video_url')
    .eq('owner_id', session.user.id).eq('is_active', true)
    .order('artist', { ascending: true }).limit(500);
  if (error) {
    catalogNotice(error.message || 'Could not load the guest song list.', true);
    return;
  }
  approvedSongCatalog = data || [];
  renderApprovedSongCatalog();
  if (activeEvent) renderKaraokeRequests();
}

async function approveCatalogEntry(artist, song, sourceUrl) {
  if (catalogSaving) return false;
  const normalizedUrl = canonicalYoutubeUrl(sourceUrl);
  if (!session?.user?.id || !artist?.trim() || !song?.trim() || !normalizedUrl) {
    catalogNotice('Provide an artist, song title and valid YouTube karaoke URL.', true);
    return false;
  }
  catalogSaving = true;
  karaokeCatalogAddButton.disabled = true;
  catalogNotice('Checking YouTube playback eligibility…');
  try {
    // Only explicit DJ approvals enter the guest catalog. A regular YouTube
    // search result or a guest-submitted video never becomes approved by itself.
    const check = await validateYoutubeVideo(normalizedUrl, true);
    if (!check.valid || check.embeddable === false) {
      throw new Error(check.error || 'This video is not publicly embeddable on Karaoke TV. Choose another version.');
    }
    const existing = approvedSongCatalog.find(item =>
      item.artist.trim().toLowerCase() === artist.trim().toLowerCase() &&
      item.song.trim().toLowerCase() === song.trim().toLowerCase());
    const values = {
      artist: artist.trim().slice(0, 120),
      song: song.trim().slice(0, 160),
      video_url: normalizedUrl,
      approved_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const write = existing
      ? await supabase.from('dropmysong_karaoke_catalog').update(values)
          .eq('id', existing.id).eq('owner_id', session.user.id)
      : await supabase.from('dropmysong_karaoke_catalog')
          .insert({ ...values, owner_id: session.user.id });
    if (write.error) throw write.error;
    catalogNotice('✓ Approved! Guests can now pick this song from the Karaoke TV list.');
    await loadApprovedSongCatalog();
    return true;
  } catch (error) {
    catalogNotice(error?.message || 'Could not add song to the list.', true);
    return false;
  } finally {
    catalogSaving = false;
    karaokeCatalogAddButton.disabled = false;
  }
}


const bulkCatalogButton = document.querySelector('#karaokeCatalogBulkButton');
let bulkCatalogRunning = false;
const candidateVideoIds = new Map([
  ['Usher|U Got It Bad','a63mJJ1bi3I'],
  ['Ne-Yo|So Sick','M3Q9A7QWWFI'],
  ['SZA|Snooze','MM2EQbLou30'],
  ['Les Cowboys Fringants|Les étoiles filantes','WGEj-ZS8i8U'],
  ['Eminem|Lose Yourself','F-p2BQ4H1nA'],
]);

function catalogWords(value) {
  return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function catalogKey(row) {
  return catalogWords(row.artist)+'|'+catalogWords(row.song);
}
function matchesCatalogSong(row, video) {
  if (!video || video.privacy_status !== 'public' || video.upload_status !== 'processed'
      || video.embeddable !== true || video.available_in_canada !== true) return false;
  const title = ' '+catalogWords(video.title)+' ';
  const artist = ' '+catalogWords(row.artist)+' ';
  const song = ' '+catalogWords(row.song)+' ';
  if (!title.includes(song)) return false;
  // Do not guess at versions when artist credits or the actual song title differ.
  const artistWords = artist.trim().split(' ').filter(w=>!['ft','feat','featuring','and','the','et'].includes(w));
  if (!artistWords.length || !artistWords.every(w=>title.includes(' '+w+' '))) return false;
  return !/\b(reaction|tutorial|review|live concert|official music video|with vocals|guide vocals|vocal cover)\b/.test(title)
    && (/\bkaraoke\b/.test(title) || /\b(instrumental with lyrics|backing track)\b/.test(title));
}

async function bulkApproveCatalog() {
  if (bulkCatalogRunning || catalogSaving || !session?.user?.id) return;
  const ownerId = session.user.id;
  const key = 'dms_karaoke_bulk_attempted_'+ownerId;
  let attempted = new Set();
  try { attempted = new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch {}
  await loadApprovedSongCatalog();
  const known = new Set(approvedSongCatalog.map(catalogKey));
  let pending = karaokeSuggestions.filter(row=>!known.has(catalogKey(row)) && !attempted.has(catalogKey(row)));
  if (!pending.length) {
    catalogNotice('All remaining songs were attempted. Clear skipped songs to retry missing versions.');
    return;
  }
  // Keep some of YouTube's daily search allowance available for live DJ searches.
  pending = pending.slice(0,25);
  bulkCatalogRunning = true;
  catalogSaving = true;
  bulkCatalogButton.disabled = true;
  karaokeCatalogAddButton.disabled = true;
  let added = 0, skipped = 0, stopped = '';
  try {
    for (let i=0; i<pending.length; i++) {
      if (session?.user?.id !== ownerId) { stopped = 'DJ session changed.'; break; }
      const row = pending[i];
      const rowKey = catalogKey(row);
      catalogNotice('Checking '+(i+1)+'/'+pending.length+': '+row.artist+' — '+row.song+' · '+added+' added');
      let match = null;
      const videoId = candidateVideoIds.get(row.artist+'|'+row.song);
      if (videoId) {
        const {data,error} = await supabase.functions.invoke('youtube-search',{body:{action:'validate',video_id:videoId}});
        if (error) { stopped = error.message || 'Validation unavailable.'; break; }
        if (data?.valid && data?.karaoke_only === true && matchesCatalogSong(row,data.video)) match = data.video;
      }
      if (!match) {
        const {data,error} = await supabase.functions.invoke('youtube-search',{body:{action:'search',query:row.artist+' '+row.song}});
        if (error || !data || data.error) { stopped = data?.error || error?.message || 'YouTube unavailable or quota reached.'; break; }
        if (data.karaoke_only !== true || data.filtered_for_embedding !== true) { stopped = 'Karaoke validation service is not ready.'; break; }
        if (data.results?.length && data.results.some(v=>typeof v.available_in_canada !== 'boolean')) { stopped = 'Deploy the updated YouTube validation service first.'; break; }
        match = (data.results || []).find(v=>matchesCatalogSong(row,v));
      }
      if (match) {
        const url = canonicalYoutubeUrl(match.url);
        if (!url) { stopped = 'Invalid video URL returned.'; break; }
        const {error} = await supabase.from('dropmysong_karaoke_catalog').insert({
          owner_id:ownerId, artist:row.artist, song:row.song, video_url:url
        });
        if (error) { stopped = error.message || 'Could not save approved video.'; break; }
        added++;
      } else { skipped++; }
      attempted.add(rowKey);
      try { localStorage.setItem(key,JSON.stringify([...attempted])); } catch {}
    }
  } catch(error) {
    stopped = error?.message || 'Import interrupted.';
  } finally {
    bulkCatalogRunning = false;
    catalogSaving = false;
    bulkCatalogButton.disabled = false;
    karaokeCatalogAddButton.disabled = false;
    await loadApprovedSongCatalog();
    catalogNotice(added+' verified videos added · '+skipped+' skipped.'+(stopped?' Stopped: '+stopped:' Run the next batch to continue.'), Boolean(stopped));
  }
}
bulkCatalogButton?.addEventListener('click',bulkApproveCatalog);
document.querySelector('#karaokeCatalogRetryButton')?.addEventListener('click',()=>{
  if (bulkCatalogRunning || !session?.user?.id) return;
  try {localStorage.removeItem('dms_karaoke_bulk_attempted_'+session.user.id);} catch {}
  catalogNotice('Skipped songs can now be retried.');
});

async function approveRequestForCatalog(id, button) {
  const row = requests.find(item => item.id === id && item.request_type === 'karaoke');
  if (!row) return;
  const url = row.karaoke_video_url || row.song_url || '';
  if (!youtubeVideoId(url)) return;
  button.disabled = true;
  try {
    const saved = await approveCatalogEntry(row.artist, row.song, url);
    if (saved) showDashboardNotice('Karaoke added to the guest song list.', 'success');
  } finally {
    button.disabled = false;
  }
}

karaokeCatalogAddForm?.addEventListener('submit', async event => {
  event.preventDefault();
  const saved = await approveCatalogEntry(
    karaokeCatalogArtist.value,
    karaokeCatalogSong.value,
    karaokeCatalogVideo.value
  );
  if (saved) karaokeCatalogAddForm.reset();
});

karaokeCatalogAdminList?.addEventListener('click', async event => {
  const button = event.target.closest('[data-karaoke-catalog-remove]');
  if (!button || !session?.user?.id) return;
  button.disabled = true;
  const { error } = await supabase.from('dropmysong_karaoke_catalog').delete()
    .eq('id', button.dataset.karaokeCatalogRemove)
    .eq('owner_id', session.user.id);
  if (error) {
    catalogNotice(error.message || 'Could not remove song.', true);
    button.disabled = false;
    return;
  }
  catalogNotice('Song removed from the guest list.');
  await loadApprovedSongCatalog();
});

async function recheckKaraokeVideo(id) {
  const row = requests.find(item => item.id === id);
  if (!row) return;

  const url = row.karaoke_video_url || row.song_url || '';
  if (!youtubeVideoId(url)) {
    showDashboardNotice(t('dashboard.youtubeVideoRequired'), 'error');
    return;
  }

  showDashboardNotice(t('dashboard.youtubeRechecking'));
  const validation = await validateYoutubeVideo(url, true);
  if (!validation.valid) {
    showDashboardNotice(validation.error || t('dashboard.youtubeUnavailableNow'), 'error');
    return;
  }

  showDashboardNotice(
    validation.embeddable === false
      ? t('dashboard.youtubeDirectFallbackReady')
      : t('dashboard.youtubeVerifiedReady'),
    'success'
  );
}

async function saveKaraokeVideo(id, url) {
  const { error } = await supabase
    .from('song_requests')
    .update({ karaoke_video_url: url || null, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    if (/karaoke_video_url/i.test(error.message || '')) {
      showDashboardNotice(t('dashboard.karaokeUpgradeRequired'), 'error');
    } else {
      showDashboardNotice(error.message, 'error');
    }
    return false;
  }

  showDashboardNotice(url ? t('dashboard.youtubeVideoSaved') : t('dashboard.youtubeVideoRemoved'), 'success');
  await loadRequests();
  return true;
}

async function setKaraokeVideo(id) {
  const row = requests.find(item => item.id === id);
  if (!row) return;

  const current = row.karaoke_video_url || (youtubeVideoId(row.song_url) ? row.song_url : '');
  const value = window.prompt(t('dashboard.pasteYoutubeUrl'), current || '');
  if (value === null) return;

  const url = value.trim();
  if (!url) {
    await saveKaraokeVideo(id, null);
    return;
  }

  const normalizedUrl = canonicalYoutubeUrl(url);
  if (!normalizedUrl) {
    showDashboardNotice(t('dashboard.youtubeUrlInvalid'), 'error');
    return;
  }

  const saved = await saveKaraokeVideo(id, normalizedUrl);
  if (saved) {
    showDashboardNotice(t('dashboard.youtubeManualSaved'), 'success');
  }
}

youtubeSearchForm.addEventListener('submit', event => {
  event.preventDefault();
  const query = youtubeSearchQuery.value.trim();
  if (!query) return;
  runYoutubeSearch(query);
});

closeYoutubeSearch.addEventListener('click', closeYoutubeSearchModal);
youtubeSearchModal.addEventListener('click', event => {
  if (event.target === youtubeSearchModal) closeYoutubeSearchModal();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !youtubeSearchModal.classList.contains('hidden')) {
    closeYoutubeSearchModal();
  }
});

function requestCard(row, index, type, canReorder = false) {
  const source = type === 'karaoke' ? karaokeRequests() : songRequests();
  const duplicateCount = source.filter(other =>
    other.id !== row.id &&
    other.status !== 'rejected' &&
    `${other.artist}`.trim().toLowerCase() === `${row.artist}`.trim().toLowerCase() &&
    `${other.song}`.trim().toLowerCase() === `${row.song}`.trim().toLowerCase()
  ).length;

  const preview = row.song_url
    ? `<div class="request-media-preview" data-song-preview-url="${escapeHtml(row.song_url)}" data-preview-compact="true" data-preview-title="${escapeHtml(row.song)}" data-preview-subtitle="${escapeHtml(row.artist)}" data-preview-open-label="${escapeHtml(t('dashboard.openSongLink'))}"></div>`
    : '';
  const paymentPending = Number(row.tip_amount || 0) > 0 && row.payment_status === 'pending';
  const karaokeVideoReady = type === 'karaoke' && !!youtubeVideoId(row.karaoke_video_url || row.song_url || '');
  const karaokePreflightIssue = type === 'karaoke' ? karaokePreflightIssues.get(row.id) : null;
  const paymentConfirmed = Number(row.tip_amount || 0) > 0 && row.payment_status === 'confirmed';
  const methodLabel = row.payment_method === 'etransfer' ? t('dashboard.etransfer') : row.payment_method === 'paypal' ? 'PayPal' : '';
  const personPrefix = type === 'karaoke' ? '🎤 ' : '👤 ';
  const personBadge = row.requester_name
    ? `<span class="request-meta-chip person">${personPrefix}${escapeHtml(row.requester_name)}</span>`
    : '';
  const tipBadge = row.tip_amount
    ? `<span class="request-meta-chip tip">♥ ${Number(row.tip_amount).toFixed(2)}</span>`
    : '';
  const refundBadge = row.paypal_refund_state === 'completed'
    ? '<span class="request-meta-chip payment confirmed">↩ PayPal refunded</span>'
    : row.paypal_refund_state === 'pending'
      ? '<span class="request-meta-chip payment pending">↩ Refund processing</span>'
      : row.paypal_refund_state === 'needs_review'
        ? '<span class="request-meta-chip payment pending">⚠ Refund needs review</span>'
        : '';
  const paymentBadge = paymentPending
    ? `<span class="request-meta-chip payment pending">⏳ ${escapeHtml(t('dashboard.paymentPending'))}${methodLabel ? ` · ${escapeHtml(methodLabel)}` : ''}</span>`
    : paymentConfirmed
      ? `<span class="request-meta-chip payment confirmed">✓ ${escapeHtml(t('dashboard.paymentConfirmed'))}</span>`
      : '';
  const duplicateBadge = duplicateCount
    ? `<span class="request-meta-chip duplicate">🔥 ${duplicateCount + 1} ${escapeHtml(t('dashboard.requestsPlural'))}</span>`
    : '';
  const statusLabel = type === 'karaoke'
    ? t(`status.karaoke.${row.status}Label`)
    : t(`status.${row.status}`);

  let actions = '';
  if (paymentPending && ['pending', 'cant_find'].includes(row.status)) {
    actions = `
      <div class="payment-confirmation-box">
        <div>
          <strong>${escapeHtml(t('dashboard.awaitingPayment'))}</strong>
          <p>${escapeHtml(t('dashboard.paymentDetail', { amount: Number(row.tip_amount).toFixed(2), method: methodLabel || t('dashboard.payment') }))}${row.payment_sender_name ? ` · ${escapeHtml(t('dashboard.sender'))}: ${escapeHtml(row.payment_sender_name)}` : ''}</p>
        </div>
        <button class="action-button success" data-confirm-payment="${row.id}">${escapeHtml(t('dashboard.confirmPayment'))}</button>
      </div>
      <div class="request-actions two">
        <button class="action-button danger" data-action="rejected" data-id="${row.id}">${escapeHtml(t('dashboard.reject'))}</button>
        <button class="action-button" data-action="cant_find" data-id="${row.id}">${escapeHtml(t('dashboard.cantFind'))}</button>
      </div>`;
  } else if (row.status === 'pending' || row.status === 'cant_find') {
    actions = `
      <div class="request-actions">
        <button class="action-button primary" data-action="accepted" data-id="${row.id}">${escapeHtml(t('dashboard.accept'))}</button>
        <button class="action-button danger" data-action="rejected" data-id="${row.id}">${escapeHtml(t('dashboard.reject'))}</button>
        <button class="action-button" data-action="cant_find" data-id="${row.id}">${escapeHtml(t('dashboard.cantFind'))}</button>
      </div>`;
  } else if (row.status === 'accepted') {
    actions = type === 'karaoke'
      ? `<div class="request-actions two">
          <button class="action-button primary karaoke-call" data-action="playing" data-id="${row.id}">${escapeHtml(t('dashboard.callSinger'))}</button>
          <button class="action-button success" data-action="played" data-id="${row.id}">${escapeHtml(t('dashboard.completed'))}</button>
        </div>`
      : `<div class="request-actions two">
          <button class="action-button primary" data-action="playing" data-id="${row.id}">${escapeHtml(t('dashboard.playing'))}</button>
          <button class="action-button success" data-action="played" data-id="${row.id}">${escapeHtml(t('dashboard.markPlayed'))}</button>
        </div>`;
  } else if (row.status === 'playing') {
    actions = type === 'karaoke'
      ? `<div class="request-actions">
          <button class="action-button primary" type="button" data-karaoke-play="${row.id}">${escapeHtml(t('dashboard.startKaraoke'))}</button>
          <button class="action-button success" data-action="played" data-id="${row.id}">${escapeHtml(t('dashboard.completed'))}</button>
          <button class="action-button" data-action="accepted" data-id="${row.id}">${escapeHtml(t('dashboard.backQueue'))}</button>
        </div>
        <div class="request-actions karaoke-queue-actions">
          <button class="action-button" type="button" data-karaoke-recall="${row.id}">${escapeHtml(t('dashboard.recallSinger'))}</button>
          <button class="action-button" type="button" data-karaoke-skip="${row.id}">${escapeHtml(t('dashboard.skipSinger'))}</button>
          <button class="action-button danger" type="button" data-karaoke-noshow="${row.id}">${escapeHtml(t('dashboard.noShow'))}</button>
        </div>`
      : `<div class="request-actions two">
          <button class="action-button success" data-action="played" data-id="${row.id}">${escapeHtml(t('dashboard.markPlayed'))}</button>
          <button class="action-button" data-action="accepted" data-id="${row.id}">${escapeHtml(t('dashboard.backQueue'))}</button>
        </div>`;
  }

  const catalogEntry = type === 'karaoke' ? approvedSongCatalog.find(item =>
    item.artist.trim().toLowerCase() === String(row.artist || '').trim().toLowerCase() &&
    item.song.trim().toLowerCase() === String(row.song || '').trim().toLowerCase()) : null;
  const karaokeProviderTools = type === 'karaoke' ? `
    <div class="karaoke-provider-tools">
      <span class="request-meta-chip ${karaokeVideoReady ? 'confirmed' : 'pending'}">${karaokeVideoReady ? '▶ YouTube ready' : '⚠ YouTube video needed'}</span>
      ${karaokePreflightIssue ? `<span class="request-meta-chip karaoke-preflight-failed">⚠ ${escapeHtml(t('dashboard.preflightFailedBadge'))}</span>` : ''}
      <div class="karaoke-provider-actions">
        <button type="button" class="action-button" data-youtube-search="${row.id}">🔎 ${escapeHtml(t('dashboard.searchYoutube'))}</button>
        <button type="button" class="action-button ${karaokeVideoReady ? '' : 'primary'}" data-karaoke-video="${row.id}">${escapeHtml(karaokeVideoReady ? t('dashboard.changeYoutubeVideo') : t('dashboard.setYoutubeVideo'))}</button>
        ${karaokeVideoReady ? `<button type="button" class="action-button" data-youtube-recheck="${row.id}">✓ ${escapeHtml(t('dashboard.recheckYoutube'))}</button>` : ''}
        ${karaokeVideoReady ? `<button type="button" class="action-button" data-karaoke-catalog-approve="${row.id}">${escapeHtml(catalogEntry ? '↻ Update approved version' : '＋ Add to guest song list')}</button>` : ''}
      </div>
    </div>` : '';

  const reorderTools = canReorder ? `
    <div class="queue-order-tools" title="${escapeHtml(t('dashboard.dragToReorder'))}">
      <span class="drag-handle" aria-hidden="true">⋮⋮</span>
      <button type="button" class="queue-move-button" data-move-request="-1" data-id="${row.id}" aria-label="${escapeHtml(t('dashboard.moveUp'))}">↑</button>
      <button type="button" class="queue-move-button" data-move-request="1" data-id="${row.id}" aria-label="${escapeHtml(t('dashboard.moveDown'))}">↓</button>
    </div>` : '';

  return `
    <article class="request-card ${index === 0 ? 'highlight' : ''} ${type === 'karaoke' ? 'karaoke-card' : 'song-card'}" data-request-id="${row.id}" data-request-type="${type}" draggable="${canReorder ? 'true' : 'false'}">
      ${reorderTools}
      <div class="request-card-layout ${preview ? 'has-preview' : ''}">
        ${preview}
        <div class="request-card-body">
          <div class="request-card-head">
            <div class="request-card-title-block">
              <div class="request-card-kicker">
                <span class="request-number">#${index + 1}</span>
                <span class="request-type-pill ${type}">${escapeHtml(type === 'karaoke' ? t('dashboard.karaoke') : t('host.song'))}</span>
                <span class="status-pill ${row.status}">${escapeHtml(statusLabel)}</span>
                ${type === 'karaoke' && row.status === 'playing' && row.singer_confirmed_at
                  ? `<span class="status-pill accepted">✓ ${escapeHtml(getLanguage() === 'fr' ? 'En route' : 'On My Way')}</span>`
                  : ''}
                <span class="request-time">${escapeHtml(relativeTime(row.created_at, getLanguage()))}</span>
              </div>
              <p class="request-artist">${escapeHtml(row.artist)}</p>
              <h3>${escapeHtml(row.song)}</h3>
              <div class="request-meta">${personBadge}${tipBadge}${paymentBadge}${refundBadge}${duplicateBadge}</div>
            </div>
          </div>
          ${row.message ? `<p class="request-note">“${escapeHtml(row.message)}”</p>` : ''}
          ${karaokeProviderTools}
          ${actions}
        </div>
      </div>
    </article>`;
}

function activeQueueRows(type) {
  const activeStatuses = new Set(['pending', 'accepted', 'playing', 'cant_find']);
  const source = type === 'karaoke' ? karaokeRequests() : songRequests();
  return source.filter(row => activeStatuses.has(row.status));
}

async function saveQueueOrder(type, orderedIds) {
  if (!activeEvent || !orderedIds.length) return;
  queueReorderInProgress = true;
  try {
    for (let index = 0; index < orderedIds.length; index += 1) {
      const { error } = await supabase
        .from('song_requests')
        .update({ sort_order: index + 1 })
        .eq('id', orderedIds[index])
        .eq('event_id', activeEvent.id);
      if (error) throw error;
    }
    showDashboardNotice(t('dashboard.queueOrderSaved'), 'success');
  } catch (error) {
    showDashboardNotice(error?.message || t('dashboard.queueOrderFailed'), 'error');
  } finally {
    queueReorderInProgress = false;
    await loadRequests();
    }
}

async function moveRequest(id, type, direction) {
  const rows = activeQueueRows(type);
  const index = rows.findIndex(row => row.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= rows.length) return;
  [rows[index], rows[target]] = [rows[target], rows[index]];
  await saveQueueOrder(type, rows.map(row => row.id));
}

function enableDragReordering(container, type) {
  let dragged = null;

  container.querySelectorAll('.request-card[draggable="true"]').forEach(card => {
    card.addEventListener('dragstart', event => {
      if (event.target.closest('button, a, input, textarea, select')) {
        event.preventDefault();
        return;
      }
      dragged = card;
      card.classList.add('dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', card.dataset.requestId || '');
    });

    card.addEventListener('dragend', async () => {
      card.classList.remove('dragging');
      container.querySelectorAll('.request-card').forEach(item => item.classList.remove('drag-over'));
      if (!dragged) return;
      dragged = null;
      const orderedIds = [...container.querySelectorAll('.request-card[data-request-id]')].map(item => item.dataset.requestId);
      await saveQueueOrder(type, orderedIds);
    });
  });

  container.addEventListener('dragover', event => {
    if (!dragged) return;
    event.preventDefault();
    const target = event.target.closest('.request-card[data-request-id]');
    if (!target || target === dragged) return;
    container.querySelectorAll('.request-card').forEach(item => item.classList.remove('drag-over'));
    target.classList.add('drag-over');
    const rect = target.getBoundingClientRect();
    const after = event.clientY > rect.top + rect.height / 2;
    container.insertBefore(dragged, after ? target.nextSibling : target);
  });
}

function sendKaraokeControl(action, requestId = null) {
  const row = requestId
    ? requests.find(item => item.id === requestId)
    : karaokeRequests().find(item => item.status === 'playing');
  if (!row || !activeEvent || row.status !== 'playing') {
    showDashboardNotice(t('dashboard.noSingerCalled'), 'error');
    return;
  }

  const message = {
    action,
    event_id: activeEvent.id,
    request_id: row.id,
    sent_at: lastControlSentAt = Math.max(Date.now(), lastControlSentAt + 1),
  };

  // Save the latest command for TVs that miss the realtime broadcast.
  // The existing events owner policy protects this write.
  const ownerId = session?.user?.id;
  if (ownerId) {
    persistedControlQueue = persistedControlQueue.catch(() => {}).then(async () => {
      const {data,error} = await supabase.from('events').update({karaoke_control:message})
        .eq('id',message.event_id).eq('owner_id',ownerId).select('id').maybeSingle();
      if (error || !data) console.warn('Could not persist karaoke command',error?.message || 'Event not accessible');
    });
  }

  try { karaokeControlChannel?.postMessage(message); } catch {}
  try {
    localStorage.setItem('dropmysong-karaoke-control', JSON.stringify(message));
    localStorage.removeItem('dropmysong-karaoke-control');
  } catch {}

  clearInterval(karaokeControlRetryTimer);
  pendingRemoteControl = message;
  function transmitRemoteControl() {
    if (pendingRemoteControl !== message || activeEvent?.id !== message.event_id || Date.now() - message.sent_at > 12000) {
      clearInterval(karaokeControlRetryTimer);
      if (pendingRemoteControl === message) pendingRemoteControl = null;
      return;
    }
    if (karaokeRemoteReady && karaokeRemoteChannel) {
      karaokeRemoteChannel.send({ type: 'broadcast', event: 'karaoke-control', payload: message })
        .catch(error => console.warn('Drop My Song remote karaoke control failed:', error));
    }
  }
  karaokeControlRetryTimer = setInterval(transmitRemoteControl, 1800);
  transmitRemoteControl();

  const noticeKey = {
    play: 'dashboard.karaokeStarted',
    pause: 'dashboard.karaokePaused',
    restart: 'dashboard.karaokeRestarted',
    stop: 'dashboard.karaokeStopped',
  }[action];

  if (action === 'play' || action === 'restart') {
    const connected = karaokeTvLastSeen && Date.now() - karaokeTvLastSeen < 12000;
    showDashboardNotice(
      connected
        ? (getLanguage() === 'fr'
            ? 'Commande envoyée à la TV. Le démarrage est automatique; vérifiez l’état de lecture.'
            : 'Play command sent. Karaoke starts automatically; check the TV playback status.')
        : (getLanguage() === 'fr'
            ? 'TV non connectée. Ouvrez Karaoke TV et connectez-vous sur cet appareil.'
            : 'Karaoke TV is not connected. Open Karaoke TV and sign in on that device.'),
      connected ? 'success' : 'error'
    );
  } else if (noticeKey) showDashboardNotice(t(noticeKey), 'success');
}

async function recallSinger(id) {
  const row = requests.find(item => item.id === id);
  if (!row || (row.request_type || 'song') !== 'karaoke' || row.status !== 'playing') {
    showDashboardNotice(t('dashboard.noSingerCalled'), 'error');
    return;
  }

  const recalledAt = new Date().toISOString();
  const { error } = await supabase
    .from('song_requests')
    // A deliberate recall is a fresh invitation to sing. Reset the previous
    // "I'm Coming" confirmation, so the guest receives one new alert.
    .update({ updated_at: recalledAt, singer_confirmed_at: null })
    .eq('id', id);

  if (error) {
    showDashboardNotice(error.message, 'error');
    return;
  }

  await broadcastGuestStatus(row, 'playing');
  const pushSent = await sendKaraokePush(row);
  await loadRequests();
  if (pushSent !== false) showDashboardNotice(t('dashboard.singerRecalled'), 'success');
}

async function moveSingerToEnd(id, noShow = false) {
  const row = requests.find(item => item.id === id);
  if (!row || (row.request_type || 'song') !== 'karaoke' || row.status !== 'playing') {
    showDashboardNotice(t('dashboard.noSingerCalled'), 'error');
    return;
  }

  sendKaraokeControl('stop', id);

  const activeRows = activeQueueRows('karaoke').filter(item => item.id !== id);
  const maxSortOrder = activeRows.reduce((max, item) => Math.max(max, Number(item.sort_order || 0)), 0);
  const updatedAt = new Date().toISOString();

  const { error } = await supabase
    .from('song_requests')
    .update({
      status: 'accepted',
      sort_order: maxSortOrder + 1,
      played_at: null,
      updated_at: updatedAt,
    })
    .eq('id', id);

  if (error) {
    showDashboardNotice(error.message, 'error');
    return;
  }

  await broadcastGuestStatus(row, 'accepted');
  await loadRequests();
  showDashboardNotice(t(noShow ? 'dashboard.noShowMoved' : 'dashboard.singerSkipped'), 'success');
}

async function completeAndCallNext() {
  if (!activeEvent) return;
  const rows = karaokeRequests();
  const current = rows.find(row => row.status === 'playing');

  if (!current) {
    showDashboardNotice(t('dashboard.noSingerCalled'), 'error');
    return;
  }

  const next = rows.find(row => row.status === 'accepted') || null;

  if (next) {
    const nextSource = next.karaoke_video_url || next.song_url || '';
    if (!youtubeVideoId(nextSource)) {
      showDashboardNotice(t('dashboard.nextSingerVideoRequired'), 'error');
      return;
    }

    showDashboardNotice(t('dashboard.youtubeRechecking'));
    const nextValidation = await validateYoutubeVideo(nextSource, true);
    if (!nextValidation.valid) {
      showDashboardNotice(nextValidation.error || t('dashboard.nextSingerVideoUnavailable'), 'error');
      return;
    }
  }

  sendKaraokeControl('stop', current.id);

  const completedAt = new Date().toISOString();
  const { error: completeError } = await supabase
    .from('song_requests')
    .update({
      status: 'played',
      played_at: completedAt,
      updated_at: completedAt,
    })
    .eq('id', current.id);

  if (completeError) {
    showDashboardNotice(completeError.message, 'error');
    return;
  }

  await broadcastGuestStatus(current, 'played');

  if (!next) {
    showDashboardNotice(t('dashboard.karaokeCompletedNoNext'), 'success');
    await loadRequests();
    return;
  }

  const nextAt = new Date().toISOString();
  const { error: nextError } = await supabase
    .from('song_requests')
    .update({
      status: 'playing',
      played_at: null,
      updated_at: nextAt,
    })
    .eq('id', next.id);

  if (nextError) {
    showDashboardNotice(nextError.message, 'error');
    await loadRequests();
    return;
  }

  await broadcastGuestStatus(next, 'playing');
  await sendKaraokePush(next);
  showDashboardNotice(t('dashboard.nextSingerCalled', { name: next.requester_name || t('request.singer') }), 'success');
  await loadRequests();
}

async function sendKaraokePush(row) {
  if (!row?.id || (row.request_type || 'song') !== 'karaoke') return false;
  try {
    const { error } = await supabase.functions.invoke('karaoke-ready-push', {
      body: { request_id: row.id },
    });
    if (error) throw error;
    return true;
  } catch (error) {
    console.warn('Drop My Song push notification failed:', error);
    showDashboardNotice(t('dashboard.pushDeliveryFailed'), 'error');
    return false;
  }
}

async function updateStatus(id, status) {
  const row = requests.find(item => item.id === id);
  if (!row) return;

  // Paid PayPal requests can only be rejected after PayPal accepts the refund.
  if (status === 'rejected' && row.payment_method === 'paypal') {
    const {data:sessionData}=await supabase.auth.getSession();
    if (!sessionData?.session) {
      showDashboardNotice('Sign in as the event owner to refund a PayPal payment.','error');
      return;
    }
    const button=document.querySelector(`[data-action="rejected"][data-id="${id}"]`);
    if(button)button.disabled=true;
    showDashboardNotice('Processing PayPal refund before rejecting the request…');
    try {
      const {data,error}=await supabase.functions.invoke('reject-paypal-request',{
        body:{request_id:id},
      });
      if(error||!data?.ok) {
        let detail = null;
        try { detail = await error?.context?.json?.(); } catch {}
        const reason=data?.error||detail?.error||error?.message||'Refund could not be verified';
        throw new Error(reason);
      }
      if(data.refunded) showDashboardNotice('Request rejected. PayPal refund completed.','success');
      else if(data.refund_pending) showDashboardNotice('Request rejected. PayPal is processing the refund.','success');
      else showDashboardNotice('Unpaid request rejected; no refund was necessary.','success');
      await loadRequests();
    } catch(error) {
      showDashboardNotice(error?.message || 'Refund failed. Request was not rejected.','error');
      await loadRequests();
    } finally {if(button)button.disabled=false;}
    return;
  }
  // Interac e-Transfers must be refunded manually; never imply PayPal handled them.
  if (status === 'rejected' && row.payment_method === 'etransfer' && row.payment_status === 'confirmed') {
    if (!window.confirm('This Interac payment cannot be refunded automatically. Have you arranged the refund manually?')) return;
  }

  if (row.payment_method === 'paypal' &&
      ['processing', 'needs_review', 'pending'].includes(row.paypal_refund_state) && status !== 'rejected') {
    showDashboardNotice('This request has a refund in progress or requires refund review. It cannot be played or accepted.', 'error');
    return;
  }

  if (row.payment_status === 'pending' && ['accepted', 'playing', 'played'].includes(status)) {
    showDashboardNotice(t('dashboard.confirmPaymentFirst'), 'error');
    return;
  }

  if ((row.request_type || 'song') === 'karaoke' && status === 'playing') {
    const source = row.karaoke_video_url || row.song_url || '';
    if (!youtubeVideoId(source)) {
      showDashboardNotice(t('dashboard.youtubeVideoRequired'), 'error');
      return;
    }

    // Calling the singer should not wait on a remote YouTube API request.
    // Video validity remains available via Recheck Video and karaoke preflight.
    const cachedValidation = youtubeCacheRead()[youtubeValidationCacheKey(youtubeVideoId(source))]?.validation;
    if (cachedValidation?.valid === false) {
      showDashboardNotice(cachedValidation.error || t('dashboard.youtubeUnavailableNow'), 'error');
      return;
    }
  }

  const payload = { status, updated_at: new Date().toISOString() };
  if ((row.request_type || 'song') === 'karaoke' && status !== 'playing') payload.singer_confirmed_at = null;
  if ((row.request_type || 'song') === 'karaoke' && status === 'playing' && row.status !== 'playing') payload.singer_confirmed_at = null;
  if (status === 'played') payload.played_at = new Date().toISOString();
  if (status !== 'played' && row.status === 'played') payload.played_at = null;

  const { error } = await supabase.from('song_requests').update(payload).eq('id', id);
  if (error) {
    showDashboardNotice(error.message, 'error');
    return;
  }

  await broadcastGuestStatus(row, status);
  if ((row.request_type || 'song') === 'karaoke' && status === 'playing') {
    await sendKaraokePush(row);
  }
  await loadRequests();
}

async function confirmPayment(id) {
  const row = requests.find(item => item.id === id);
  if (!row) return;
  const { error } = await supabase.from('song_requests').update({
    payment_status: 'confirmed',
    payment_confirmed_at: new Date().toISOString(),
  }).eq('id', id);
  if (error) {
    showDashboardNotice(error.message, 'error');
    return;
  }
  await broadcastPaymentStatus(row, 'confirmed');
  showDashboardNotice(t('dashboard.paymentConfirmedNotice'), 'success');
  await loadRequests();
}

async function broadcastPaymentStatus(row, paymentStatus) {
  if (!row?.guest_token) return;
  const channel = supabase.channel(`dropmysong-request-${row.id}-${row.guest_token}`);
  try {
    await channel.send({
      type: 'broadcast',
      event: 'payment-update',
      payload: { request_id: row.id, payment_status: paymentStatus, updated_at: new Date().toISOString() },
    });
  } catch (error) {
    console.warn('DropMySong payment broadcast failed.', error);
  } finally {
    supabase.removeChannel(channel);
  }
}

async function broadcastGuestStatus(row, status) {
  if (!row?.guest_token) return;
  const channel = supabase.channel(`dropmysong-request-${row.id}-${row.guest_token}`);
  try {
    await new Promise((resolve,reject) => {
      const timer=setTimeout(()=>reject(new Error('Realtime subscription timeout')),2200);
      channel.subscribe(state => {
        if (state === 'SUBSCRIBED') { clearTimeout(timer);resolve(); }
        if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') {clearTimeout(timer);reject(new Error(state));}
      });
    });
    await channel.send({
      type:'broadcast',event:'status-update',
      payload:{request_id:row.id,request_type:row.request_type||'song',status,updated_at:new Date().toISOString()},
    });
  } catch(error) {
    console.warn('DropMySong guest broadcast failed; polling remains enabled.',error);
  } finally {supabase.removeChannel(channel);}
}

function renderSongSideRail() {
  const rows = songRequests();
  const playing = rows.find(row => row.status === 'playing');
  nowPlayingTitle.textContent = playing?.song || t('dashboard.nothingYet');
  nowPlayingArtist.textContent = playing?.artist || t('dashboard.markPlaying');

  const next = rows.filter(row => row.status === 'accepted').slice(0, 8);
  nextUpCount.textContent = next.length;
  nextUpList.innerHTML = next.length
    ? next.map((row, index) => `<div class="mini-item queue-mini-item"><span class="mini-rank">${index + 1}</span><div><strong>${escapeHtml(row.song)}</strong><span class="muted">${escapeHtml(row.artist)}</span></div></div>`).join('')
    : `<div class="empty-state">${escapeHtml(t('dashboard.noAccepted'))}</div>`;
}

function renderKaraokePreflight() {
  if (!karaokePreflightQueued || !karaokePreflightReady || !karaokePreflightMissing || !karaokePreflightStatus || !karaokePreflightCheck) return;

  const queued = karaokeRequests().filter(row => ['accepted', 'playing'].includes(row.status));
  const ready = queued.filter(row => youtubeVideoId(row.karaoke_video_url || row.song_url || ''));
  const missing = queued.length - ready.length;
  const failed = queued.filter(row => karaokePreflightIssues.has(row.id)).length;

  karaokePreflightQueued.textContent = String(queued.length);
  karaokePreflightReady.textContent = String(ready.length);
  karaokePreflightMissing.textContent = String(missing);
  karaokePreflightCheck.disabled = karaokePreflightRunning || queued.length === 0;

  if (karaokePreflightRunning) {
    karaokePreflightStatus.textContent = t('dashboard.preflightRunning');
  } else if (!queued.length) {
    karaokePreflightStatus.textContent = t('dashboard.preflightNoQueue');
  } else if (failed) {
    karaokePreflightStatus.textContent = t('dashboard.preflightProblems', { count: failed });
  } else if (missing) {
    karaokePreflightStatus.textContent = t('dashboard.preflightMissing', { count: missing });
  } else {
    karaokePreflightStatus.textContent = t('dashboard.preflightReady');
  }
}

async function runKaraokePreflight() {
  if (karaokePreflightRunning) return;

  const queued = karaokeRequests().filter(row => ['accepted', 'playing'].includes(row.status));
  if (!queued.length) {
    renderKaraokePreflight();
    return;
  }

  karaokePreflightRunning = true;
  karaokePreflightIssues = new Map();
  renderKaraokePreflight();
  renderKaraokeRequests();

  let checked = 0;
  for (const row of queued) {
    const source = row.karaoke_video_url || row.song_url || '';
    if (!youtubeVideoId(source)) {
      karaokePreflightIssues.set(row.id, t('dashboard.youtubeVideoRequired'));
      continue;
    }

    const validation = await validateYoutubeVideo(source, true);
    checked += 1;
    if (!validation.valid) {
      karaokePreflightIssues.set(row.id, validation.error || t('dashboard.youtubeUnavailableNow'));
    }
  }

  karaokePreflightRunning = false;
  renderKaraokePreflight();
  renderKaraokeRequests();

  const missing = queued.filter(row => !youtubeVideoId(row.karaoke_video_url || row.song_url || '')).length;
  const failed = karaokePreflightIssues.size - missing;

  if (karaokePreflightIssues.size) {
    showDashboardNotice(t('dashboard.preflightFinishedProblems', {
      missing,
      failed: Math.max(0, failed),
    }), 'error');
  } else {
    showDashboardNotice(t('dashboard.preflightFinishedReady', { count: checked }), 'success');
  }
}

function renderKaraokeSideRail() {
  const rows = karaokeRequests();
  const current = rows.find(row => row.status === 'playing') || null;
  const ready = rows.filter(row => row.status === 'playing');
  karaokeReadyList.innerHTML = ready.length
    ? ready.map(row => `<div class="mini-item karaoke-ready-mini"><strong>🎤 ${escapeHtml(row.requester_name || t('request.singer'))}</strong><span>${escapeHtml(row.artist)} — ${escapeHtml(row.song)}</span></div>`).join('')
    : `<div class="empty-state">${escapeHtml(t('dashboard.noSingerCalled'))}</div>`;

  const next = rows.filter(row => row.status === 'accepted').slice(0, 8);

  karaokeControlSinger.textContent = current?.requester_name || t('dashboard.noSingerCalled');
  karaokeControlSong.textContent = current
    ? `${current.artist} — ${current.song}`
    : t('dashboard.callSingerToLoad');

  [karaokePlayControl, karaokePauseControl, karaokeRestartControl, karaokeStopControl, karaokeNextSingerControl]
    .forEach(button => { button.disabled = !current; });

  karaokeNextSingerControl.textContent = next.length
    ? t('dashboard.completeNextSinger')
    : t('dashboard.completeCurrentSinger');

  karaokeNextCount.textContent = next.length;
  karaokeNextList.innerHTML = next.length
    ? next.map((row, index) => `<div class="mini-item queue-mini-item"><span class="mini-rank">${index + 1}</span><div><strong>${escapeHtml(row.requester_name || t('request.singer'))}</strong><span class="muted">${escapeHtml(row.artist)} — ${escapeHtml(row.song)}</span></div></div>`).join('')
    : `<div class="empty-state">${escapeHtml(t('dashboard.noKaraokeAccepted'))}</div>`;
}

function renderHistory() {
  const songs = songRequests()
    .filter(row => row.status === 'played')
    .sort((a, b) => new Date(b.played_at || b.updated_at) - new Date(a.played_at || a.updated_at));
  const karaoke = karaokeRequests()
    .filter(row => row.status === 'played')
    .sort((a, b) => new Date(b.played_at || b.updated_at) - new Date(a.played_at || a.updated_at));

  playedCount.textContent = songs.length;
  karaokePlayedCount.textContent = karaoke.length;

  playedList.innerHTML = songs.length
    ? songs.map(row => `<div class="played-item"><strong>✓ ${escapeHtml(row.artist)} — ${escapeHtml(row.song)}</strong><span class="muted">${escapeHtml(row.requester_name || t('request.guest'))}</span></div>`).join('')
    : `<div class="empty-state">${escapeHtml(t('dashboard.noPlayed'))}</div>`;

  karaokePlayedList.innerHTML = karaoke.length
    ? karaoke.map(row => `<div class="played-item"><strong>🎤 ${escapeHtml(row.requester_name || t('request.singer'))}</strong><span class="muted">${escapeHtml(row.artist)} — ${escapeHtml(row.song)}</span></div>`).join('')
    : `<div class="empty-state">${escapeHtml(t('dashboard.noKaraokeHistory'))}</div>`;
}

requestSearch.addEventListener('input', renderSongRequests);
statusFilter.addEventListener('change', renderSongRequests);
karaokeSearch.addEventListener('input', renderKaraokeRequests);
karaokeStatusFilter.addEventListener('change', renderKaraokeRequests);

document.querySelectorAll('[data-karaoke-global-control]').forEach(button => {
  button.addEventListener('click', () => sendKaraokeControl(button.dataset.karaokeGlobalControl));
});
karaokeNextSingerControl.addEventListener('click', completeAndCallNext);
karaokePreflightCheck?.addEventListener('click', runKaraokePreflight);

requestsToggle.addEventListener('change', () => updateEventSetting('requests_enabled', requestsToggle.checked, t('dashboard.requests')));
karaokeToggle.addEventListener('change', () => updateEventSetting('karaoke_enabled', karaokeToggle.checked, t('dashboard.karaoke')));
tipsToggle.addEventListener('change', async () => {
  await updateEventSetting('tips_visible', tipsToggle.checked, t('dashboard.showTips'));
  syncTipVisibilityControls();
});
tipsRequiredToggle.addEventListener('change', async () => {
  await updateEventSetting('tips_enabled', tipsRequiredToggle.checked, t('dashboard.tipsRequired'));
});

function syncTipVisibilityControls() {
  const showTips = !!activeEvent && activeEvent.tips_visible !== false;
  tipsRequiredToggleCard?.classList.toggle('hidden', !showTips);
  requireTipSettingRow?.classList.toggle('hidden', !showTips);
  tipsRequiredToggle.disabled = !showTips || !activeEvent;
  requireTipSetting.disabled = !showTips || !activeEvent;
}

async function updateEventSetting(field, value, label) {
  if (!activeEvent) return;
  const { error } = await supabase.from('events').update({ [field]: value }).eq('id', activeEvent.id);
  if (error) {
    showDashboardNotice(error.message, 'error');
    if (field === 'requests_enabled') requestsToggle.checked = !value;
    if (field === 'karaoke_enabled') karaokeToggle.checked = !value;
    if (field === 'tips_visible') {
      tipsToggle.checked = !value;
      syncTipVisibilityControls();
    }
    if (field === 'tips_enabled') {
      tipsRequiredToggle.checked = !value;
      requireTipSetting.checked = !value;
    }
    return;
  }
  activeEvent[field] = value;
  events = events.map(item => item.id === activeEvent.id ? { ...item, [field]: value } : item);
  if (field === 'tips_enabled') {
    tipsRequiredToggle.checked = value;
    requireTipSetting.checked = value;
  }
  if (field === 'tips_visible') syncTipVisibilityControls();
  broadcastEventSettings(activeEvent.id);
  showDashboardNotice(t(value ? 'dashboard.settingEnabled' : 'dashboard.settingDisabled', { name: label }), 'success');
}

function broadcastEventSettings(eventId) {
  if (!eventId) return;
  // The database is the source of truth. The broadcast makes already-open
  // guest forms refresh immediately; periodic checks cover missed messages.
  const channel = supabase.channel('dropmysong-event-settings-' + eventId);
  channel.subscribe(status => {
    if (status !== 'SUBSCRIBED') return;
    channel.send({ type:'broadcast', event:'settings-updated', payload:{ event_id:eventId } })
      .catch(error => console.warn('Event settings broadcast unavailable:', error))
      .finally(() => supabase.removeChannel(channel));
  });
}

function normalizeTipOptions(value) {
  const list = Array.isArray(value) ? value : [5, 10, 15, 20];
  const cleaned = list.map(Number).filter(amount => Number.isFinite(amount) && amount > 0).slice(0, 4);
  while (cleaned.length < 4) cleaned.push([5, 10, 15, 20][cleaned.length]);
  return cleaned;
}

async function checkPayPalSandboxSetup() {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/paypal-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ action: 'status' }),
    });
    const data = await response.json();
    if (!response.ok || data?.environment !== 'sandbox') throw Error('Sandbox status check failed');
    paypalConfiguredValue.textContent = data.ready
      ? 'PayPal Sandbox — test credentials configured'
      : 'PayPal Sandbox — missing test credentials (see Supabase Secrets)';
  } catch {
    paypalConfiguredValue.textContent = 'PayPal Sandbox — setup status unavailable';
  }
}

function syncPaymentSettingsForm() {
  const disabled = !activeEvent;
  paymentSettingsForm.querySelectorAll('input,button').forEach(control => { control.disabled = disabled; });
  paymentSettingsEventName.textContent = activeEvent ? activeEvent.name : t('dashboard.selectEventForPayments');
  syncTipVisibilityControls();
  if (!activeEvent) return;

  requireTipSetting.checked = !!activeEvent.tips_enabled;
  tipsRequiredToggle.checked = !!activeEvent.tips_enabled;
  const options = normalizeTipOptions(activeEvent.tip_options);
  tipOptionInputs.forEach((input, index) => { input.value = options[index]; });
  paypalConfiguredValue.textContent = 'Sandbox test mode — checking setup…';
  void checkPayPalSandboxSetup();
  etransferConfiguredValue.textContent = ETRANSFER_EMAIL;
}

paymentSettingsForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!activeEvent) return;

  const tipOptions = tipOptionInputs.map(input => Number(input.value)).filter(amount => Number.isFinite(amount) && amount > 0);
  if (tipOptions.length !== 4) {
    showDashboardNotice(t('dashboard.fourTipAmountsRequired'), 'error');
    return;
  }

  const tipsRequired = requireTipSetting.checked;

  const payload = {
    tips_enabled: tipsRequired,
    tip_options: tipOptions,
  };

  const { error } = await supabase.from('events').update(payload).eq('id', activeEvent.id);
  if (error) {
    showDashboardNotice(error.message, 'error');
    return;
  }

  activeEvent = { ...activeEvent, ...payload };
  events = events.map(item => item.id === activeEvent.id ? { ...item, ...payload } : item);
  tipsRequiredToggle.checked = tipsRequired;
  syncPaymentSettingsForm();
  broadcastEventSettings(activeEvent.id);
  showDashboardNotice(t('dashboard.paymentSettingsSaved'), 'success');
});

function syncHostAccessPanel() {
  const disabled = !activeEvent;
  generateHostQr.disabled = disabled;
  regenerateHostQr.disabled = disabled;
  copyHostInviteLink.disabled = !hostInviteUrl;
  hostAccessEventName.textContent = activeEvent ? activeEvent.name : t('dashboard.selectEventForHost');
}

function clearHostInviteQr() {
  hostInviteUrl = '';
  hostInviteEventId = null;
  hostInviteLink.textContent = '';
  hostInviteQr.innerHTML = '';
  hostInviteQrWrap.classList.add('hidden');
  if (copyHostInviteLink) copyHostInviteLink.disabled = true;
}

function randomHostInviteToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = '';
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function renderHostInviteQr(url) {
  hostInviteQr.innerHTML = '';
  hostInviteLink.textContent = url;
  hostInviteQrWrap.classList.remove('hidden');
  if (window.QRCode) {
    new window.QRCode(hostInviteQr, {
      text: url,
      width: 180,
      height: 180,
      colorDark: '#05070b',
      colorLight: '#ffffff',
      correctLevel: window.QRCode.CorrectLevel.M,
    });
  } else {
    hostInviteQr.innerHTML = `<div class="empty-state">${escapeHtml(url)}</div>`;
  }
  copyHostInviteLink.disabled = false;
}

async function createHostQrInvite() {
  if (!activeEvent) {
    showDashboardNotice(t('dashboard.selectEventForHost'), 'error');
    return;
  }

  generateHostQr.disabled = true;
  regenerateHostQr.disabled = true;

  const token = randomHostInviteToken();
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const { error: deleteError } = await supabase
    .from('host_invites')
    .delete()
    .eq('event_id', activeEvent.id);

  if (deleteError) {
    generateHostQr.disabled = false;
    regenerateHostQr.disabled = false;
    showDashboardNotice(deleteError.message || t('dashboard.hostInviteCreateFailed'), 'error');
    return;
  }

  const { error } = await supabase.from('host_invites').insert({
    event_id: activeEvent.id,
    token_hash: tokenHash,
    event_name: activeEvent.name,
    event_slug: activeEvent.slug,
    created_by: session?.user?.id || null,
    expires_at: expiresAt,
  });

  generateHostQr.disabled = false;
  regenerateHostQr.disabled = false;

  if (error) {
    showDashboardNotice(error.message || t('dashboard.hostInviteCreateFailed'), 'error');
    return;
  }

  const url = new URL('host.html', appBaseUrl());
  url.searchParams.set('invite', token);
  hostInviteUrl = url.toString();
  hostInviteEventId = activeEvent.id;
  renderHostInviteQr(hostInviteUrl);
  showDashboardNotice(t('dashboard.hostInviteCreated'), 'success');
}

generateHostQr.addEventListener('click', createHostQrInvite);
regenerateHostQr.addEventListener('click', createHostQrInvite);

copyHostInviteLink.addEventListener('click', async () => {
  if (!hostInviteUrl || hostInviteEventId !== activeEvent?.id) return;
  await copyText(hostInviteUrl);
  showDashboardNotice(t('dashboard.hostInviteLinkCopied'), 'success');
});

copyEventLink.addEventListener('click', async () => {
  if (!activeEvent) return;
  await copyText(eventLinkBox.textContent);
  showDashboardNotice(t('dashboard.linkCopied'), 'success');
});

copyKaraokeLink.addEventListener('click', async () => {
  if (!activeEvent) return;
  await copyText(karaokeLinkBox.textContent);
  showDashboardNotice(t('dashboard.linkCopied'), 'success');
});

copyTvDownloaderCode?.addEventListener('click', async () => {
  try {
    await copyText('3418627');
    showDashboardNotice(t('dashboard.tvCodeCopied'), 'success');
  } catch (error) {
    showDashboardNotice(t('dashboard.tvCopyFailed'), 'error');
  }
});

karaokeTvPairButton?.addEventListener('click', async () => {
  const code = karaokeTvPairCode.value.trim();
  const fr = getLanguage() === 'fr';
  if (!activeEvent) {
    karaokeTvPairNotice.textContent = fr ? 'Sélectionne un événement.' : 'Select an event first.';
    return;
  }
  if (!/^[0-9]{6}$/.test(code)) {
    karaokeTvPairNotice.textContent = fr ? 'Entre le code de 6 chiffres affiché sur la TV.' : 'Enter the six-digit code shown on your TV.';
    karaokeTvPairCode.focus();
    return;
  }
  karaokeTvPairButton.disabled = true;
  karaokeTvPairNotice.textContent = fr ? 'Connexion de la TV…' : 'Connecting TV…';
  try {
    const { data, error } = await supabase.rpc('claim_dropmysong_tv_pair', {
      p_code: code,
      p_event_id: activeEvent.id,
    });
    if (error) throw error;
    if (!data) throw new Error(fr ? 'Code invalide, expiré ou déjà utilisé.' : 'Invalid, expired, or already-used TV code.');
    karaokeTvPairCode.value = '';
    karaokeTvPairNotice.textContent = fr
      ? '✓ TV jumelée ! Elle va ouvrir le karaoké automatiquement.'
      : '✓ TV paired! It will open Karaoke TV automatically.';
  } catch (error) {
    karaokeTvPairNotice.textContent = error.message || 'Could not pair this TV.';
  } finally {
    karaokeTvPairButton.disabled = false;
  }
});
karaokeTvPairCode?.addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); karaokeTvPairButton.click(); }
});

openKaraokePlayer.addEventListener('click', () => {
  if (!activeEvent) {
    showDashboardNotice(t('dashboard.selectEventForKaraokeTv'), 'error');
    return;
  }
  const url = `./karaoke.html?event=${encodeURIComponent(activeEvent.id)}`;
  window.open(url, 'dropmysong-karaoke-tv');
});

async function copyText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  area.remove();
}

eventForm.addEventListener('submit', async event => {
  event.preventDefault();
  const name = document.querySelector('#eventName').value.trim();
  const eventDate = document.querySelector('#eventDate').value || null;
  const requestedSlug = document.querySelector('#eventSlug').value.trim();
  const slug = slugify(requestedSlug || name);
  if (!name || !slug) return;

  const { data: authData } = await supabase.auth.getUser();
  const ownerId = authData.user?.id;
  if (!ownerId) return showDashboardNotice('You must be signed in.', 'error');

  const { data, error } = await supabase.from('events').insert({
    owner_id: ownerId,
    name,
    slug,
    event_date: eventDate,
    requests_enabled: true,
    karaoke_enabled: true,
    tips_enabled: false,
    is_active: events.filter(item => !item.archived_at).length === 0,
  }).select('id').single();

  if (error) return showDashboardNotice(error.message, 'error');
  eventForm.reset();
  showDashboardNotice(t('dashboard.eventCreated'), 'success');
  await loadEvents(data?.id || null);
  setTab('events');
});

function renderEvents() {
  const visibleEvents = events.filter(event => !event.archived_at);
  if (!visibleEvents.length) {
    eventsList.innerHTML = `<div class="empty-state">${escapeHtml(t('dashboard.createToStart'))}</div>`;
    return;
  }
  const locale = getLanguage() === 'fr' ? 'fr-CA' : 'en-CA';
  eventsList.innerHTML = visibleEvents.map(event => `
    <div class="event-item ${activeEvent?.id === event.id ? 'selected' : ''}">
      <div>
        <div class="event-title-line">
          <strong>${escapeHtml(event.name)}</strong>
          <span class="event-state ${event.is_active ? 'active' : ''}">${escapeHtml(t(event.is_active ? 'dashboard.active' : 'dashboard.inactive'))}</span>
        </div>
        <small>${event.event_date ? escapeHtml(new Date(event.event_date + 'T00:00:00').toLocaleDateString(locale)) : escapeHtml(t('dashboard.noDate'))} · /?event=${escapeHtml(event.slug)}</small>
      </div>
      <div class="event-actions">
        <button class="secondary-button" data-select-event="${event.id}">${escapeHtml(t('dashboard.open'))}</button>
        <button class="secondary-button" data-show-qr="${event.id}">${escapeHtml(t('dashboard.qr'))}</button>
        ${event.is_active ? '' : `<button class="ghost-button" data-activate-event="${event.id}">${escapeHtml(t('dashboard.makeActive'))}</button>`}
        ${archiveSupported ? `<button class="ghost-button archive-event-button" data-archive-event="${event.id}">${escapeHtml(t('analytics.archiveEvent'))}</button>` : ''}
      </div>
    </div>`).join('');

  eventsList.querySelectorAll('[data-select-event]').forEach(button => button.addEventListener('click', () => openEvent(button.dataset.selectEvent)));
  eventsList.querySelectorAll('[data-show-qr]').forEach(button => button.addEventListener('click', () => openQrModal(button.dataset.showQr)));
  eventsList.querySelectorAll('[data-activate-event]').forEach(button => button.addEventListener('click', () => makeEventActive(button.dataset.activateEvent)));
  eventsList.querySelectorAll('[data-archive-event]').forEach(button => button.addEventListener('click', () => archiveEvent(button.dataset.archiveEvent)));
}

async function archiveEvent(id) {
  if (!archiveSupported) {
    showDashboardNotice(t('analytics.archiveSetupRequired'), 'error');
    return;
  }

  const event = events.find(item => item.id === id);
  if (!event) return;
  if (!window.confirm(t('analytics.archiveConfirm', { name: event.name }))) return;

  const { error } = await supabase.from('events').update({
    archived_at: new Date().toISOString(),
    is_active: false,
    requests_enabled: false,
    karaoke_enabled: false,
  }).eq('id', id);

  if (error) {
    showDashboardNotice(error.message, 'error');
    return;
  }

  // Revoke any still-valid host QR for an archived event.
  await supabase.from('host_invites').delete().eq('event_id', id);

  showDashboardNotice(t('analytics.eventArchived'), 'success');
  if (analyticsEventId === id) analyticsRows = [];
  await loadEvents();
  if (currentTab === 'analytics') await loadAnalytics();
}

async function restoreArchivedEvent(id) {
  if (!archiveSupported) return;
  const { error } = await supabase.from('events').update({
    archived_at: null,
  }).eq('id', id);

  if (error) {
    showDashboardNotice(error.message, 'error');
    return;
  }

  showDashboardNotice(t('analytics.eventRestored'), 'success');
  await loadEvents(id);
  setTab('events');
}

function renderAnalyticsEventOptions() {
  if (!analyticsEventSelect) return;

  if (!events.length) {
    analyticsEventSelect.innerHTML = '';
    analyticsEventId = null;
    return;
  }

  if (!analyticsEventId || !events.some(event => event.id === analyticsEventId)) {
    analyticsEventId = activeEvent?.id || events.find(event => event.is_active && !event.archived_at)?.id || events[0]?.id || null;
  }

  const locale = getLanguage() === 'fr' ? 'fr-CA' : 'en-CA';
  analyticsEventSelect.innerHTML = events.map(event => {
    const date = event.event_date
      ? new Date(event.event_date + 'T00:00:00').toLocaleDateString(locale)
      : t('dashboard.noDate');
    const archived = event.archived_at ? ` · ${t('analytics.archived')}` : '';
    return `<option value="${event.id}">${escapeHtml(event.name)} · ${escapeHtml(date)}${escapeHtml(archived)}</option>`;
  }).join('');

  if (analyticsEventId) analyticsEventSelect.value = analyticsEventId;
}

async function loadAnalytics(eventId = null) {
  if (!analyticsEventSelect) return;

  const targetId = eventId || analyticsEventSelect.value || analyticsEventId || activeEvent?.id || events[0]?.id || null;
  analyticsEventId = targetId;

  if (!targetId) {
    analyticsRows = [];
    renderAnalytics();
    return;
  }

  analyticsEventSelect.value = targetId;
  exportAnalyticsCsv.disabled = true;

  const { data, error } = await supabase
    .from('song_requests')
    .select('id,event_id,request_type,artist,song,requester_name,status,tip_amount,payment_status,created_at,updated_at,played_at')
    .eq('event_id', targetId)
    .order('created_at', { ascending: true });

  exportAnalyticsCsv.disabled = false;

  if (error) {
    analyticsRows = [];
    showDashboardNotice(error.message, 'error');
    renderAnalytics();
    return;
  }

  analyticsRows = (data || []).map(row => ({ ...row, request_type: row.request_type || 'song' }));
  renderAnalytics();
  updateDashboardHeader();
}

function money(amount) {
  const locale = getLanguage() === 'fr' ? 'fr-CA' : 'en-CA';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 2,
  }).format(Number(amount || 0));
}

function groupAnalytics(rows, keyFn) {
  const map = new Map();
  rows.forEach(row => {
    const rawKey = keyFn(row);
    if (!rawKey) return;
    const key = rawKey.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      existing.rows.push(row);
    } else {
      map.set(key, { key: rawKey, count: 1, rows: [row] });
    }
  });
  return [...map.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

function renderAnalytics() {
  if (!analyticsContent || !analyticsEmpty) return;

  const event = events.find(item => item.id === analyticsEventId) || null;
  analyticsEmpty.classList.toggle('hidden', !!event);
  analyticsContent.classList.toggle('hidden', !event);
  exportAnalyticsCsv.disabled = !event || !analyticsRows.some(row => row.status === 'played');

  if (!event) {
    archivedEventCount.textContent = events.filter(item => item.archived_at).length;
    renderArchivedEvents();
    return;
  }

  const rows = analyticsRows;
  const songs = rows.filter(row => row.request_type !== 'karaoke');
  const karaoke = rows.filter(row => row.request_type === 'karaoke');
  const played = rows.filter(row => row.status === 'played');
  const rejected = rows.filter(row => row.status === 'rejected');
  const cantFind = rows.filter(row => row.status === 'cant_find');
  const confirmedTips = rows
    .filter(row => row.payment_status === 'confirmed')
    .reduce((sum, row) => sum + Number(row.tip_amount || 0), 0);
  const pendingTips = rows
    .filter(row => row.payment_status === 'pending')
    .reduce((sum, row) => sum + Number(row.tip_amount || 0), 0);
  const completion = rows.length ? Math.round((played.length / rows.length) * 100) : 0;

  analyticsTotalRequests.textContent = rows.length;
  analyticsTotalBreakdown.textContent = t('analytics.songKaraokeBreakdown', { songs: songs.length, karaoke: karaoke.length });
  analyticsPlayed.textContent = played.length;
  analyticsCompletionRate.textContent = t('analytics.completionRate', { rate: completion });
  analyticsConfirmedTips.textContent = money(confirmedTips);
  analyticsPendingTips.textContent = t('analytics.pendingTips', { amount: money(pendingTips) });
  analyticsRejected.textContent = rejected.length + cantFind.length;
  analyticsRejectedBreakdown.textContent = t('analytics.rejectedBreakdown', { rejected: rejected.length, cantFind: cantFind.length });

  const tracks = groupAnalytics(rows, row => `${row.artist || ''} — ${row.song || ''}`).slice(0, 6);
  analyticsTrackCount.textContent = new Set(rows.map(row => `${row.artist || ''}|${row.song || ''}`.toLowerCase())).size;
  analyticsTopTracks.innerHTML = tracks.length
    ? tracks.map((item, index) => {
        const row = item.rows[0];
        const type = item.rows.some(track => track.request_type === 'karaoke') && item.rows.some(track => track.request_type !== 'karaoke')
          ? t('analytics.mixed')
          : row.request_type === 'karaoke' ? t('host.karaoke') : t('host.song');
        return `
          <div class="analytics-rank-item">
            <span class="analytics-rank-number">${index + 1}</span>
            <div>
              <strong>${escapeHtml(row.song)}</strong>
              <small>${escapeHtml(row.artist)} · ${escapeHtml(type)}</small>
            </div>
            <span class="analytics-rank-count">×${item.count}</span>
          </div>`;
      }).join('')
    : `<div class="empty-state compact">${escapeHtml(t('analytics.noRequests'))}</div>`;

  const artists = groupAnalytics(rows, row => row.artist || '').slice(0, 6);
  analyticsArtistCount.textContent = new Set(rows.map(row => String(row.artist || '').trim().toLowerCase()).filter(Boolean)).size;
  analyticsTopArtists.innerHTML = artists.length
    ? artists.map((item, index) => `
        <div class="analytics-rank-item">
          <span class="analytics-rank-number">${index + 1}</span>
          <div><strong>${escapeHtml(item.key)}</strong><small>${escapeHtml(t('analytics.requestsCount', { count: item.count }))}</small></div>
          <span class="analytics-rank-count">×${item.count}</span>
        </div>`).join('')
    : `<div class="empty-state compact">${escapeHtml(t('analytics.noRequests'))}</div>`;

  const statuses = ['played', 'playing', 'accepted', 'pending', 'cant_find', 'rejected'];
  analyticsStatusMix.innerHTML = statuses.map(status => {
    const count = rows.filter(row => row.status === status).length;
    const percent = rows.length ? Math.round((count / rows.length) * 100) : 0;
    return `
      <div class="analytics-status-row">
        <div><strong>${escapeHtml(t(`status.${status}`))}</strong><span>${count}</span></div>
        <div class="analytics-status-track"><i class="status-${status}" style="width:${percent}%"></i></div>
      </div>`;
  }).join('');

  const recent = played
    .slice()
    .sort((a, b) => new Date(b.played_at || b.updated_at) - new Date(a.played_at || a.updated_at))
    .slice(0, 8);

  analyticsRecentPlayed.innerHTML = recent.length
    ? recent.map((row, index) => `
        <div class="analytics-rank-item">
          <span class="analytics-rank-number">✓</span>
          <div>
            <strong>${escapeHtml(row.song)}</strong>
            <small>${escapeHtml(row.artist)} · ${escapeHtml(row.request_type === 'karaoke' ? t('host.karaoke') : t('host.song'))}</small>
          </div>
          <span class="analytics-played-time">${escapeHtml(relativeTime(row.played_at || row.updated_at, getLanguage()))}</span>
        </div>`).join('')
    : `<div class="empty-state compact">${escapeHtml(t('analytics.nonePlayed'))}</div>`;

  renderArchivedEvents();
}

function renderArchivedEvents() {
  if (!archivedEventsList) return;

  if (!archiveSupported) {
    archivedEventCount.textContent = '—';
    archivedEventsList.innerHTML = `<div class="empty-state">${escapeHtml(t('analytics.archiveSetupRequired'))}</div>`;
    return;
  }

  const archived = events
    .filter(event => event.archived_at)
    .sort((a, b) => new Date(b.archived_at) - new Date(a.archived_at));

  archivedEventCount.textContent = archived.length;

  if (!archived.length) {
    archivedEventsList.innerHTML = `<div class="empty-state compact">${escapeHtml(t('analytics.noArchivedEvents'))}</div>`;
    return;
  }

  const locale = getLanguage() === 'fr' ? 'fr-CA' : 'en-CA';
  archivedEventsList.innerHTML = archived.map(event => {
    const eventDate = event.event_date
      ? new Date(event.event_date + 'T00:00:00').toLocaleDateString(locale)
      : t('dashboard.noDate');
    const archivedDate = new Date(event.archived_at).toLocaleDateString(locale);
    return `
      <article class="archive-item">
        <div>
          <strong>${escapeHtml(event.name)}</strong>
          <small>${escapeHtml(eventDate)} · ${escapeHtml(t('analytics.archivedOn', { date: archivedDate }))}</small>
        </div>
        <div class="archive-actions">
          <button class="secondary-button" type="button" data-analytics-event="${event.id}">${escapeHtml(t('analytics.viewAnalytics'))}</button>
          <button class="ghost-button" type="button" data-restore-event="${event.id}">${escapeHtml(t('analytics.restoreEvent'))}</button>
          <button class="ghost-button delete-event-button" type="button" data-delete-event="${event.id}">${escapeHtml(t('analytics.deletePermanently'))}</button>
        </div>
      </article>`;
  }).join('');

  archivedEventsList.querySelectorAll('[data-analytics-event]').forEach(button => {
    button.addEventListener('click', async () => {
      analyticsEventId = button.dataset.analyticsEvent;
      renderAnalyticsEventOptions();
      await loadAnalytics(analyticsEventId);
      document.querySelector('#analyticsTab')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  archivedEventsList.querySelectorAll('[data-restore-event]').forEach(button => {
    button.addEventListener('click', () => restoreArchivedEvent(button.dataset.restoreEvent));
  });

  archivedEventsList.querySelectorAll('[data-delete-event]').forEach(button => {
    button.addEventListener('click', () => permanentlyDeleteEvent(button.dataset.deleteEvent));
  });
}

async function permanentlyDeleteEvent(id) {
  const event = events.find(item => item.id === id && item.archived_at);
  if (!event) return;

  const confirmation = window.prompt(t('analytics.deleteConfirm', { name: event.name }));
  if (confirmation === null) return;
  if (confirmation.trim() !== event.name) {
    showDashboardNotice(t('analytics.deleteNameMismatch'), 'error');
    return;
  }

  const { data, error } = await supabase.rpc('delete_owned_event', {
    p_event_id: event.id,
  });

  if (error) {
    const message = error.message?.includes('delete_owned_event')
      ? t('analytics.deleteSetupRequired')
      : error.message;
    showDashboardNotice(message || t('analytics.deleteFailed'), 'error');
    return;
  }

  if (!data) {
    showDashboardNotice(t('analytics.deleteFailed'), 'error');
    return;
  }

  if (analyticsEventId === event.id) {
    analyticsEventId = null;
    analyticsRows = [];
  }

  showDashboardNotice(t('analytics.eventDeleted'), 'success');
  await loadEvents();
  renderAnalyticsEventOptions();
  renderArchivedEvents();
  if (currentTab === 'analytics') await loadAnalytics();
}

analyticsEventSelect.addEventListener('change', () => {
  analyticsEventId = analyticsEventSelect.value || null;
  loadAnalytics(analyticsEventId);
});

function csvCell(value) {
  const text = value == null ? '' : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

exportAnalyticsCsv.addEventListener('click', () => {
  const event = events.find(item => item.id === analyticsEventId);
  if (!event) return;

  const playedRows = analyticsRows
    .filter(row => row.status === 'played')
    .slice()
    .sort((a, b) => new Date(a.played_at || a.updated_at) - new Date(b.played_at || b.updated_at));

  if (!playedRows.length) {
    showDashboardNotice(t('analytics.nonePlayed'), 'error');
    return;
  }

  const header = ['#', 'Type', 'Artist', 'Song', 'Requested By', 'Played At', 'Tip', 'Payment Status'];
  const body = playedRows.map((row, index) => [
    index + 1,
    row.request_type === 'karaoke' ? 'Karaoke' : 'Song',
    row.artist,
    row.song,
    row.requester_name || '',
    row.played_at || row.updated_at || '',
    Number(row.tip_amount || 0).toFixed(2),
    row.payment_status || '',
  ]);

  const csv = [header, ...body].map(row => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${event.slug || slugify(event.name) || 'drop-my-song-event'}-played.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showDashboardNotice(t('analytics.exported'), 'success');
});

async function makeEventActive(id) {
  const { error: clearError } = await supabase.from('events').update({ is_active: false }).neq('id', id);
  if (clearError) return showDashboardNotice(clearError.message, 'error');
  const { error } = await supabase.from('events').update({ is_active: true }).eq('id', id);
  if (error) return showDashboardNotice(error.message, 'error');
  await loadEvents(id);
}

function setTab(tab) {
  currentTab = ['queue', 'karaoke', 'played', 'analytics', 'events'].includes(tab) ? tab : 'queue';
  document.querySelectorAll('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.tab === currentTab));
  document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.add('hidden'));
  document.querySelector(`#${currentTab}Tab`)?.classList.remove('hidden');
  updateDashboardHeader();
  if (currentTab === 'analytics') {
    renderAnalyticsEventOptions();
    loadAnalytics(analyticsEventSelect.value || analyticsEventId || activeEvent?.id || events[0]?.id || null);
  }
}

document.querySelectorAll('.nav-item').forEach(button => {
  button.addEventListener('click', () => setTab(button.dataset.tab));
});

function updateDashboardHeader() {
  updateRequestNotifications();
  const titles = {
    queue: t('dashboard.songRequests'),
    karaoke: t('dashboard.karaokeRequests'),
    played: t('dashboard.playedTitle'),
    analytics: t('analytics.title'),
    events: t('dashboard.eventsTitle'),
  };
  dashboardTitle.textContent = titles[currentTab];
  const count = currentTab === 'queue'
    ? activeCount(songRequests())
    : currentTab === 'karaoke'
      ? activeCount(karaokeRequests())
      : currentTab === 'played'
        ? songRequests().filter(row => row.status === 'played').length + karaokeRequests().filter(row => row.status === 'played').length
        : currentTab === 'analytics'
          ? analyticsRows.length
          : events.filter(event => !event.archived_at).length;
  requestCount.textContent = count;
}

function renderEventLinksAndQr() {
  if (!activeEvent) return;
  const guestUrl = buildGuestUrl(activeEvent.slug);
  const karaokeGuestUrl = buildGuestUrl(activeEvent.slug, 'karaoke');
  // The main event QR still offers Song and Karaoke. The dedicated karaoke
  // QR jumps directly to the karaoke request form and open suggestions.
  eventLinkBox.textContent = guestUrl;
  karaokeLinkBox.textContent = karaokeGuestUrl;
  renderQrCode(songQr, guestUrl);
  renderQrCode(karaokeQr, karaokeGuestUrl);
}

function clearQr(container) {
  if (container) container.innerHTML = '';
}

function renderQrCode(container, url) {
  if (!container) return;
  container.innerHTML = '';
  if (!url) return;
  if (window.QRCode) {
    new window.QRCode(container, {
      text: url,
      width: container.classList.contains('large') ? 260 : 180,
      height: container.classList.contains('large') ? 260 : 180,
      colorDark: '#05070b',
      colorLight: '#ffffff',
      correctLevel: window.QRCode.CorrectLevel.M,
    });
  } else {
    container.innerHTML = `<div class="empty-state">${escapeHtml(url)}</div>`;
  }
}

function openQrModal(eventId) {
  modalEvent = events.find(item => item.id === eventId) || null;
  if (!modalEvent) return;
  qrModal.classList.remove('hidden');
  renderQrModal();
}

function renderQrModal() {
  if (!modalEvent) return;
  qrModalEventName.textContent = modalEvent.name;
  const url = buildGuestUrl(modalEvent.slug);
  qrModalLink.textContent = url;
  qrInactiveWarning.classList.toggle('hidden', !!modalEvent.is_active);
  renderQrCode(qrModalCode, url);
}

closeQrModal.addEventListener('click', () => qrModal.classList.add('hidden'));
qrModal.addEventListener('click', event => {
  if (event.target === qrModal) qrModal.classList.add('hidden');
});
copyQrModalLink.addEventListener('click', async () => {
  await copyText(qrModalLink.textContent);
  showDashboardNotice(t('dashboard.linkCopied'), 'success');
});

window.addEventListener('dropmysong:languagechange', () => {
  applyTranslations();
  renderEvents();
  renderAnalyticsEventOptions();
  renderArchivedEvents();
  renderAnalytics();
  renderAll();
  syncPaymentSettingsForm();
  syncHostAccessPanel();
  renderEventLinksAndQr();
  if (modalEvent && !qrModal.classList.contains('hidden')) renderQrModal();
  if (activeEvent) activeEventName.textContent = `${activeEvent.name}${activeEvent.is_active ? '' : ` · ${t('dashboard.inactive')}`}`;
  else activeEventName.textContent = t('dashboard.noActiveEvent');
});

window.addEventListener('beforeunload', teardownRealtime);

const { data: sessionData } = await supabase.auth.getSession();
session = sessionData.session;
if (session) await enterDashboard();
