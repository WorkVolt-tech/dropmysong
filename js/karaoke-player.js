import { supabase } from './supabaseClient.js';

const params = new URLSearchParams(window.location.search);
let eventId = params.get('event') || '';
const pairedTvMode = params.get('tv') === '1';
let pairedTvSecret = '';
try { if (pairedTvMode) pairedTvSecret = localStorage.getItem('dropmysong_fire_tv_secret') || ''; } catch {}

const eventName = document.querySelector('#karaokeEventName');
const notice = document.querySelector('#karaokeTvNotice');
const playerElement = document.querySelector('#karaokeYoutubePlayer');
const fallbackPanel = document.querySelector('#karaokeYoutubeFallback');
const fallbackCopy = document.querySelector('#karaokeYoutubeFallbackCopy');
const openYoutubeFallback = document.querySelector('#openYoutubeFallback');
const empty = document.querySelector('#karaokeVideoEmpty');
const singerName = document.querySelector('#karaokeSingerName');
const songTitle = document.querySelector('#karaokeSongTitle');
const videoHint = document.querySelector('#karaokeVideoHint');
const stateBadge = document.querySelector('#karaokeStateBadge');
const playbackOverlay = document.querySelector('#karaokePlaybackOverlay');
const playbackIcon = document.querySelector('#karaokePlaybackIcon');
const playbackEyebrow = document.querySelector('#karaokePlaybackEyebrow');
const playbackTitle = document.querySelector('#karaokePlaybackTitle');
const playbackCopy = document.querySelector('#karaokePlaybackCopy');
const manualPlayButton = document.querySelector('#karaokeManualPlay');
const nextSinger = document.querySelector('#karaokeNextSinger');
const nextSong = document.querySelector('#karaokeNextSong');
const fullscreenButton = document.querySelector('#karaokeFullscreen');
const qrSmall = document.querySelector('#karaokeQrSmall');
const qrLarge = document.querySelector('#karaokeQrLarge');
const qrSmallImage = document.querySelector('#karaokeQrSmallImage');
const qrLargeImage = document.querySelector('#karaokeQrLargeImage');
const qrUrl = document.querySelector('#karaokeQrUrl');

function showEventQr(slug) {
  if (!slug) return;
  const guestUrl = new URL('./index.html', window.location.href);
  guestUrl.search = '';
  guestUrl.searchParams.set('event', slug);
  const url = guestUrl.toString();
  qrSmallImage.replaceChildren();
  qrLargeImage.replaceChildren();
  if (typeof window.QRCode !== 'function') {
    qrSmall.classList.add('hidden');
    qrLarge.classList.add('hidden');
    console.warn('DropMySong QR library could not load');
    return;
  }
  new window.QRCode(qrSmallImage, { text:url, width:50, height:50, correctLevel:window.QRCode.CorrectLevel.M });
  new window.QRCode(qrLargeImage, { text:url, width:190, height:190, correctLevel:window.QRCode.CorrectLevel.M });
  qrUrl.textContent = guestUrl.host + guestUrl.pathname + guestUrl.search;
  qrSmall.classList.remove('hidden');
  qrLarge.classList.remove('hidden');
}


let currentVideoId = '';
let currentYoutubeUrl = '';
let youtubePlayer = null;
let youtubeApiReady = null;
let directYoutubeWindow = null;
let realtimeChannel = null;
let remoteControlChannel = null;
let remoteHeartbeatTimer = null;
let pollingTimer = null;
let currentRequestId = '';
let youtubePlayerReady = false;
let pendingPlayRequestId = '';
let youtubeLoadSerial = 0;
let loadingVideoId = '';
let playStartTimer = null;
let playAttemptSerial = 0;
let lastControlKey = '';
let startRequested = false;
let loadedRequestId = '';
let refreshInFlight = false;
let refreshAgain = false;
const karaokeControlChannel = 'BroadcastChannel' in window ? new BroadcastChannel('dropmysong-karaoke-control') : null;

const tvStates = {
  waiting: {
    badge: 'WAITING',
    hint: '',
    overlay: false,
  },
  called: {
    badge: 'SINGER CALLED',
    hint: 'Singer called — waiting for the DJ to press Play.',
    overlay: true,
    icon: '🎤',
    eyebrow: 'SINGER CALLED',
    title: 'Get in position.',
    copy: 'The DJ will start the karaoke when you are ready.',
  },
  starting: {
    badge: 'STARTING',
    hint: 'Starting karaoke…',
    overlay: true,
    icon: '▶',
    eyebrow: 'STARTING',
    title: 'Here we go…',
    copy: 'Karaoke is starting now.',
  },
  playing: {
    badge: 'PLAYING',
    hint: 'Karaoke is playing.',
    overlay: false,
  },
  blocked: {
    badge: 'PLAY REQUIRED ON TV',
    hint: 'The TV browser prevented remote playback. Tap Start on this TV.',
    overlay: true,
    icon: '▶',
    eyebrow: 'TV PLAYBACK BLOCKED',
    title: 'Tap play on the TV.',
    copy: 'Your TV needs a local button press before YouTube can start with sound.',
  },
  paused: {
    badge: 'PAUSED',
    hint: 'Karaoke paused.',
    overlay: true,
    icon: '⏸',
    eyebrow: 'PAUSED',
    title: 'Hold on.',
    copy: 'The DJ will resume the karaoke when ready.',
  },
  stopped: {
    badge: 'READY',
    hint: 'Karaoke stopped — ready to start again.',
    overlay: true,
    icon: '↺',
    eyebrow: 'READY TO START',
    title: 'Back at the beginning.',
    copy: 'Waiting for the DJ to start the karaoke.',
  },
  finished: {
    badge: 'FINISHED',
    hint: 'Karaoke finished — waiting for the DJ.',
    overlay: true,
    icon: '✓',
    eyebrow: 'SONG FINISHED',
    title: 'Nice job!',
    copy: 'The DJ will bring up the next singer.',
  },
  fallback: {
    badge: 'DIRECT YOUTUBE',
    hint: 'This video must play directly on YouTube.',
    overlay: false,
  },
};

function setTvState(state) {
  const config = tvStates[state] || tvStates.waiting;
  stateBadge.textContent = config.badge;
  stateBadge.className = `karaoke-state-badge ${state}`;
  videoHint.textContent = config.hint || '';
  const manualAvailable = state === 'blocked' && !!currentVideoId;
  manualPlayButton.classList.toggle('hidden', !manualAvailable);
  manualPlayButton.textContent = state === 'paused' ? '▶ Resume on this TV'
    : state === 'stopped' ? '▶ Restart on this TV'
    : '▶ Start on this TV';

  if (!config.overlay) {
    playbackOverlay.classList.add('hidden');
    return;
  }

  playbackIcon.textContent = config.icon || '🎤';
  playbackEyebrow.textContent = config.eyebrow || '';
  playbackTitle.textContent = config.title || '';
  playbackCopy.textContent = config.copy || '';
  playbackOverlay.classList.remove('hidden');
}

function showNotice(text, type = 'error') {
  notice.textContent = text;
  notice.className = `notice ${type}`;
}

function hideNotice() {
  notice.classList.add('hidden');
}

function youtubeVideoId(value = '') {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] || '';
    if (!['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) return '';
    if (url.pathname === '/watch') return url.searchParams.get('v') || '';
    const parts = url.pathname.split('/').filter(Boolean);
    if (['embed', 'shorts', 'live'].includes(parts[0])) return parts[1] || '';
    return '';
  } catch {
    return '';
  }
}

function loadYoutubeApi() {
  if (window.YT?.Player) return Promise.resolve();
  if (youtubeApiReady) return youtubeApiReady;

  youtubeApiReady = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    let finished = false;
    const timeout = setTimeout(() => {
      if (!finished) {
        finished = true;
        reject(new Error('YouTube did not load on this TV. Check its connection or browser.'));
      }
    }, 12000);
    const ready = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      if (typeof previousReady === 'function') {
        try { previousReady(); } catch (error) { console.warn('YouTube callback failed', error); }
      }
      resolve();
    };
    window.onYouTubeIframeAPIReady = ready;

    if (!document.querySelector('script[data-dropmysong-youtube-api]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.dataset.dropmysongYoutubeApi = 'true';
      script.onerror = () => {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        reject(new Error('Could not load the YouTube player API on this TV.'));
      };
      document.head.appendChild(script);
    }
  }).catch(error => {
    youtubeApiReady = null;
    document.querySelector('script[data-dropmysong-youtube-api]')?.remove();
    throw error;
  });

  return youtubeApiReady;
}

// Keep the command pending until the iframe is ready, and allow slow TV
// connections to buffer. Never require a second click on the normal path.
function cancelPlaybackAttempt() {
  clearTimeout(playStartTimer);
  playAttemptSerial++;
  startRequested = false;
}

function attemptPlayback(restart = false, fresh = false) {
  if (!currentRequestId || !currentVideoId) return;
  startRequested = true;
  if (!youtubePlayer || !youtubePlayerReady) {
    pendingPlayRequestId = currentRequestId;
    setTvState('starting');
    return;
  }
  clearTimeout(playStartTimer);
  const attempt = ++playAttemptSerial;
  const requestId = currentRequestId;
  const videoId = currentVideoId;
  let retries = 0;
  setTvState('starting');
  const valid = () => attempt === playAttemptSerial &&
    requestId === currentRequestId && videoId === currentVideoId && startRequested;
  const issue = (first = false) => {
    if (!valid()) return;
    try {
      youtubePlayer.unMute?.();
      if (first && (fresh || restart)) {
        youtubePlayer.loadVideoById({ videoId, startSeconds: 0 });
      } else {
        youtubePlayer.playVideo();
      }
    } catch (error) {
      console.warn('Karaoke TV playback attempt failed', error);
    }
  };
  const check = () => {
    if (!valid()) return;
    let state;
    try { state = youtubePlayer.getPlayerState?.(); } catch {}
    if (state === window.YT?.PlayerState?.PLAYING) {
      setTvState('playing');
      sendRemoteHeartbeat();
      return;
    }
    if (stateBadge.classList.contains('fallback')) return;
    if (retries++ < 3) {
      // Do not restart the video during buffering; retry the play command only.
      if (state !== window.YT?.PlayerState?.BUFFERING) issue();
      playStartTimer = setTimeout(check, 4000);
      return;
    }
    setTvState('blocked');
    sendRemoteHeartbeat();
  };
  issue(true);
  playStartTimer = setTimeout(check, 4000);
}


function hideFallback() {
  fallbackPanel.classList.add('hidden');
}

function showFallback(message = 'The video owner does not allow playback inside other websites.') {
  fallbackCopy.textContent = message;
  fallbackPanel.classList.remove('hidden');
  playbackOverlay.classList.add('hidden');
  empty.classList.add('hidden');
  playerElement.classList.add('hidden');
  setTvState('fallback');
}

function closeDirectYoutubeWindow() {
  if (directYoutubeWindow && !directYoutubeWindow.closed) {
    try { directYoutubeWindow.close(); } catch {}
  }
  directYoutubeWindow = null;
}

function stopVideo(preservePending = false) {
  if (!youtubePlayerReady || !youtubePlayer) youtubeLoadSerial++;
  loadingVideoId = '';
  cancelPlaybackAttempt();
  loadedRequestId = '';
  currentVideoId = '';
  currentYoutubeUrl = '';
  currentRequestId = '';
  if (!preservePending) pendingPlayRequestId = '';
  hideFallback();
  closeDirectYoutubeWindow();
  // Reuse a ready iframe across singers so its playback permission survives.
  if (youtubePlayerReady && youtubePlayer) {
    try { youtubePlayer.stopVideo(); } catch {}
  } else {
    try { youtubePlayer?.destroy?.(); } catch {}
    youtubePlayer = null;
    youtubePlayerReady = false;
    playerElement.replaceChildren();
  }
  playerElement.classList.add('hidden');
  playbackOverlay.classList.add('hidden');
  empty.classList.remove('hidden');
  setTvState('waiting');
}

async function loadVideo(url) {
  const videoId = youtubeVideoId(url);
  if (!videoId) {
    stopVideo(Boolean(pendingPlayRequestId));
    return false;
  }
  if (videoId === currentVideoId && loadedRequestId === currentRequestId &&
      (youtubePlayer || loadingVideoId === videoId)) return true;

  // A new singer may request the same video: cue it again, never inherit play.
  if (youtubePlayer && youtubePlayerReady) {
    cancelPlaybackAttempt();
    currentVideoId = videoId;
    loadedRequestId = currentRequestId;
    currentYoutubeUrl = 'https://www.youtube.com/watch?v=' + encodeURIComponent(videoId);
    closeDirectYoutubeWindow();
    hideFallback();
    empty.classList.add('hidden');
    playerElement.classList.remove('hidden');
    try {
      youtubePlayer.cueVideoById({ videoId, startSeconds: 0 });
      setTvState('called');
      return true;
    } catch {
      try { youtubePlayer.destroy(); } catch {}
      youtubePlayer = null;
      youtubePlayerReady = false;
    }
  }

  const serial = ++youtubeLoadSerial;
  cancelPlaybackAttempt();
  loadingVideoId = videoId;
  youtubePlayerReady = false;
  try { youtubePlayer?.destroy?.(); } catch {}
  youtubePlayer = null;
  playerElement.replaceChildren();
  closeDirectYoutubeWindow();
  hideFallback();
  currentVideoId = videoId;
  loadedRequestId = currentRequestId;
  currentYoutubeUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  empty.classList.add('hidden');
  playerElement.classList.remove('hidden');
  setTvState('called');

  try {
    await loadYoutubeApi();
    if (serial !== youtubeLoadSerial || currentVideoId !== videoId) return false;
    // Set autoplay delegation before loading the cross-origin iframe.
    // Keep the same iframe for subsequent singers.
    const mount = document.createElement('iframe');
    mount.id = `karaokeYoutubeMount-${serial}`;
    mount.title = 'YouTube karaoke player';
    mount.width = '100%';
    mount.height = '100%';
    mount.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    mount.allowFullscreen = true;
    mount.referrerPolicy = 'strict-origin-when-cross-origin';
    const embed = new URL('https://www.youtube.com/embed/' + encodeURIComponent(videoId));
    embed.search = new URLSearchParams({ enablejsapi: '1', autoplay: '0', playsinline: '1', rel: '0', origin: window.location.origin }).toString();
    mount.src = embed.toString();
    playerElement.replaceChildren(mount);

    youtubePlayer = new window.YT.Player(mount, {
      videoId,
      width: '100%',
      height: '100%',
      playerVars: {
        autoplay: 0,
        rel: 0,
        playsinline: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          if (serial !== youtubeLoadSerial) return;
          youtubePlayerReady = true;
          loadingVideoId = '';
          if (pendingPlayRequestId && pendingPlayRequestId === currentRequestId) {
            pendingPlayRequestId = '';
            attemptPlayback(false, true);
          } else {
            setTvState('called');
          }
          sendRemoteHeartbeat();
        },
        onStateChange: event => {
          if (serial !== youtubeLoadSerial) return;
          const state = Number(event.data);
          if (!currentRequestId || !currentVideoId) return;
          if (state === window.YT.PlayerState.PLAYING) {
            if (!startRequested && stateBadge.classList.contains('called')) {
              try { youtubePlayer.pauseVideo(); } catch {}
              return;
            }
            clearTimeout(playStartTimer);
            setTvState('playing');
            sendRemoteHeartbeat();
          } else if (state === window.YT.PlayerState.PAUSED && currentRequestId) {
            if (!['stopped', 'finished', 'called', 'blocked', 'starting'].some(name => stateBadge.classList.contains(name))) {
              clearTimeout(playStartTimer);
              setTvState('paused');
              sendRemoteHeartbeat();
            }
          } else if (state === window.YT.PlayerState.ENDED) {
            clearTimeout(playStartTimer);
            setTvState('finished');
            sendRemoteHeartbeat();
          }
        },
        onAutoplayBlocked: () => {
          if (serial !== youtubeLoadSerial) return;
          if (youtubePlayer?.getPlayerState?.() === window.YT?.PlayerState?.PLAYING) return;
          // A blocked event can arrive during startup. Let the retry cycle finish.
          if (startRequested) return;
          clearTimeout(playStartTimer);
          setTvState('blocked');
          sendRemoteHeartbeat();
        },
        onError: event => {
          if (serial !== youtubeLoadSerial) return;
          cancelPlaybackAttempt();
          const code = Number(event.data);
          if (code === 101 || code === 150 || code === 153) {
            showFallback('This YouTube video cannot play embedded on this TV. Choose another version or open it on YouTube.');
          } else if (code === 100) {
            showFallback('This YouTube video is unavailable. Choose another karaoke version.');
          } else {
            showFallback('YouTube could not play this video inside Karaoke TV. Open it directly on YouTube.');
          }
          sendRemoteHeartbeat();
        },
      },
    });
    return true;
  } catch (error) {
    if (serial !== youtubeLoadSerial) return false;
    loadingVideoId = '';
    showFallback(error?.message || 'YouTube could not load inside Karaoke TV.');
    sendRemoteHeartbeat();
    return true;
  }
}

async function loadEvent() {
  if (pairedTvMode) {
    if (!pairedTvSecret) {
      location.replace('./tv.html');
      return false;
    }
    const { data, error } = await supabase.rpc('get_dropmysong_tv_pair', { p_secret: pairedTvSecret });
    if (error) {
      showNotice(error.message || 'Could not connect Karaoke TV.');
      return false;
    }
    if (!data?.paired || !data?.event_id) {
      try { localStorage.removeItem('dropmysong_fire_tv_secret'); } catch {}
      location.replace('./tv.html');
      return false;
    }
    eventId = data.event_id;
    eventName.textContent = data.name || 'DropMySong Karaoke';
    showEventQr(data.slug);
    hideNotice();
    return true;
  }
  if (!eventId) {
    showNotice('Missing event. Open Karaoke TV from the DJ Dashboard.');
    return false;
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    showNotice('Karaoke TV is not signed in on this device. Sign in here as the DJ, then reopen Karaoke TV.');
    const signin = document.createElement('a');
    signin.href = './dj.html';
    signin.textContent = 'Open DJ Login';
    signin.style.cssText = 'display:inline-block;margin-left:12px;color:#82e6ff;font-weight:800;min-height:44px';
    notice.append(' ', signin);
    return false;
  }

  const { data, error } = await supabase
    .from('events')
    .select('id,name,slug')
    .eq('id', eventId)
    .maybeSingle();

  if (error || !data) {
    showNotice(error?.message || 'Event not found.');
    return false;
  }

  eventName.textContent = data.name;
  showEventQr(data.slug);
  hideNotice();
  return true;
}

async function refreshStage() {
  if (refreshInFlight) { refreshAgain = true; return; }
  refreshInFlight = true;
  try { await refreshStageOnce(); } finally {
    refreshInFlight = false;
    if (refreshAgain) { refreshAgain = false; void refreshStage(); }
  }
}

async function refreshStageOnce() {
  let data, error;
  if (pairedTvMode) {
    // TV-only session: never require a DJ password or expose unrelated requests.
    const response = await supabase.rpc('get_dropmysong_tv_stage', { p_secret: pairedTvSecret });
    error = response.error;
    if (!error && !response.data) {
      try { localStorage.removeItem('dropmysong_fire_tv_secret'); } catch {}
      location.replace('./tv.html');
      return;
    }
    data = response.data?.rows || [];
  } else {
    const response = await supabase
      .from('song_requests')
      .select('id,artist,song,requester_name,status,sort_order,created_at,song_url,karaoke_video_url')
      .eq('event_id', eventId)
      .eq('request_type', 'karaoke')
      .in('status', ['accepted', 'playing'])
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    data = response.data;
    error = response.error;
  }

  if (error) {
    if (/karaoke_video_url/i.test(error.message || '')) {
      showNotice('Run the YouTube karaoke player database upgrade in Supabase first.');
    } else {
      showNotice(error.message || 'Could not load the karaoke queue.');
    }
    return;
  }

  hideNotice();
  const rows = data || [];
  const current = rows.find(row => row.status === 'playing') || null;
  const upcoming = rows.filter(row => row.status === 'accepted');
  const next = upcoming[0] || null;

  if (!current) {
    singerName.textContent = '—';
    songTitle.textContent = 'Waiting for a karaoke request…';
    videoHint.textContent = '';
    stopVideo(Boolean(pendingPlayRequestId));
  } else {
    singerName.textContent = current.requester_name || 'Singer';
    songTitle.textContent = `${current.artist} — ${current.song}`;
    currentRequestId = current.id;
    const source = current.karaoke_video_url || current.song_url || '';
    const playable = await loadVideo(source);
    if (playable) {
      if (pendingPlayRequestId === currentRequestId && youtubePlayerReady) {
        pendingPlayRequestId = '';
        attemptPlayback(false, true);
      }
    } else {
      videoHint.textContent = 'No YouTube karaoke video is assigned yet. Set one from the DJ Dashboard.';
    }
  }

  nextSinger.textContent = next?.requester_name || '—';
  nextSong.textContent = next ? `${next.artist} — ${next.song}` : 'Queue is waiting.';
}

function handleKaraokeControl(message) {
  if (!message || !['play', 'pause', 'restart', 'stop'].includes(message.action)) return;
  if (message.event_id !== eventId) return;
  const controlKey = [message.action, message.request_id, message.sent_at].join(':');
  if (controlKey === lastControlKey) return;
  lastControlKey = controlKey;

  if (message.request_id !== currentRequestId) {
    // The DJ can press Start before the TV receives the singer status update.
    // Reload the queue instead of permanently dropping that play command.
    if (message.action === 'play' || message.action === 'restart') {
      pendingPlayRequestId = message.request_id;
      void refreshStage();
      setTimeout(() => {
        if (pendingPlayRequestId === message.request_id) void refreshStage();
      }, 1200);
    }
    return;
  }

  if (!youtubePlayerReady || !youtubePlayer) {
    if (message.action === 'play' || message.action === 'restart') {
      pendingPlayRequestId = message.request_id;
      setTvState('starting');
    } else {
      pendingPlayRequestId = '';
      cancelPlaybackAttempt();
      setTvState(message.action === 'pause' ? 'paused' : 'stopped');
    }
    return;
  }

  if (message.action === 'play' || message.action === 'restart') {
    const fresh = stateBadge.classList.contains('called') || stateBadge.classList.contains('stopped');
    attemptPlayback(message.action === 'restart', fresh);
    return;
  }

  cancelPlaybackAttempt();
  pendingPlayRequestId = '';
  try {
    if (message.action === 'pause') {
      youtubePlayer.pauseVideo();
      setTvState('paused');
    } else if (message.action === 'stop') {
      youtubePlayer.pauseVideo();
      youtubePlayer.seekTo(0, true);
      setTvState('stopped');
    }
    sendRemoteHeartbeat();
  } catch (error) {
    console.warn('TV karaoke control failed:', error);
  }
}

function sendRemoteHeartbeat() {
  if (!remoteControlChannel) return;
  remoteControlChannel.send({
    type: 'broadcast',
    event: 'karaoke-tv-heartbeat',
    payload: {
      event_id: eventId,
      request_id: currentRequestId || null,
      playback_state: stateBadge.classList.contains('playing') ? 'playing' :
        stateBadge.classList.contains('blocked') ? 'blocked' :
        stateBadge.classList.contains('fallback') ? 'fallback' :
        stateBadge.classList.contains('starting') ? 'starting' :
        stateBadge.classList.contains('called') ? 'ready' :
        stateBadge.classList.contains('paused') ? 'paused' : 'idle',
      sent_at: Date.now(),
    },
  }).catch(() => {});
}

function startRemoteControl() {
  if (remoteControlChannel) supabase.removeChannel(remoteControlChannel);
  if (remoteHeartbeatTimer) clearInterval(remoteHeartbeatTimer);
  remoteControlChannel = supabase
    .channel(`dropmysong-karaoke-remote-${eventId}`)
    .on('broadcast', { event: 'karaoke-control' }, payload => {
      handleKaraokeControl(payload?.payload);
    })
    .on('broadcast', { event: 'karaoke-tv-ping' }, payload => {
      if (payload?.payload?.event_id !== eventId) return;
      sendRemoteHeartbeat();
    })
    .subscribe(status => {
      if (status !== 'SUBSCRIBED') return;
      sendRemoteHeartbeat();
      remoteHeartbeatTimer = setInterval(sendRemoteHeartbeat, 4000);
    });
}

function startRealtime() {
  if (realtimeChannel) supabase.removeChannel(realtimeChannel);
  realtimeChannel = supabase
    .channel(`dropmysong-karaoke-tv-${eventId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'song_requests',
      filter: `event_id=eq.${eventId}`,
    }, () => refreshStage())
    .subscribe();

  pollingTimer = setInterval(refreshStage, 5000);

  karaokeControlChannel?.addEventListener('message', event => handleKaraokeControl(event.data));
  window.addEventListener('storage', event => {
    if (event.key !== 'dropmysong-karaoke-control' || !event.newValue) return;
    try { handleKaraokeControl(JSON.parse(event.newValue)); } catch {}
  });

  startRemoteControl();
}

manualPlayButton.addEventListener('click', () => {
  // This local TV button supplies the user activation required on devices
  // that block scripted YouTube playback from a remote DJ/MC command.
  attemptPlayback(false, false);
});

openYoutubeFallback.addEventListener('click', () => {
  if (!currentYoutubeUrl) {
    showNotice('No YouTube video is assigned to the current singer.');
    return;
  }
  directYoutubeWindow = window.open(currentYoutubeUrl, 'dropmysong-youtube-direct');
  if (!directYoutubeWindow) {
    showNotice('The browser blocked the YouTube window. Allow pop-ups for Drop My Song and try again.');
    return;
  }
  showNotice('YouTube opened directly. Put that YouTube player fullscreen. Mark the singer Completed in the DJ Dashboard when finished.', 'success');
});

fullscreenButton.addEventListener('click', async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  } catch {
    showNotice('Fullscreen was blocked by the browser. Use the browser fullscreen control instead.');
  }
});

document.addEventListener('fullscreenchange', () => {
  fullscreenButton.textContent = document.fullscreenElement ? '✕ Exit Fullscreen' : '⛶ Fullscreen';
});

window.addEventListener('beforeunload', () => {
  closeDirectYoutubeWindow();
  try { karaokeControlChannel?.close(); } catch {}
  if (realtimeChannel) supabase.removeChannel(realtimeChannel);
  if (remoteControlChannel) supabase.removeChannel(remoteControlChannel);
  if (remoteHeartbeatTimer) clearInterval(remoteHeartbeatTimer);
  if (pollingTimer) clearInterval(pollingTimer);
});

if (await loadEvent()) {
  // Receive commands even if the YouTube iframe API is slow or blocked.
  startRealtime();
  void refreshStage();
}
