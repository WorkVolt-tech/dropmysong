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
let playbackAttempt = 0;
let lastControl = null;
let loadedRequestId = '';
let refreshRunning = false;
let refreshQueued = false;
let playRequested = false;
let actualAutoplayBlock = false;
let launchInProgress = false;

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
    badge: 'AUTOPLAY BLOCKED',
    hint: 'Automatic playback was blocked. Press Start on this TV to continue.',
    overlay: true,
    icon: '▶',
    eyebrow: 'TV PLAYBACK BLOCKED',
    title: 'Autoplay is blocked.',
    copy: 'Press Start on this TV to play the video with sound. The DJ can still control playback remotely.',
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
  const manualAvailable = state === 'blocked' && !!currentVideoId && youtubePlayerReady;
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

// Restore the early direct YouTube control path: one playVideo call on
// the already-loaded player, with no pre-play mute/unmute or state gate.
function cancelStart() {
  clearTimeout(playStartTimer);
  playbackAttempt++;
  playRequested = false;
}
function attemptPlayback(restart = false) {
  if (!currentRequestId) return;
  if (!youtubePlayer || !youtubePlayerReady) {
    pendingPlayRequestId = currentRequestId;
    setTvState('starting');
    if (!launchInProgress && currentVideoId) void mountYoutubeForStart();
    return;
  }
  cancelStart();
  actualAutoplayBlock = false;
  playRequested = true;
  hideFallback();
  playerElement.classList.remove('hidden');
  const serial = playbackAttempt;
  const player = youtubePlayer;
  const requestId = currentRequestId;
  setTvState('starting');
  try {
    if (restart) player.seekTo(0, true);
    player.playVideo();
  } catch (error) {
    console.warn('Karaoke TV play command failed', error);
    showNotice('YouTube did not accept the play command. Retry from the DJ dashboard.');
    playRequested = false;
    sendRemoteHeartbeat();
    return;
  }
  if (stateBadge.classList.contains('starting')) {
    playStartTimer = setTimeout(() => {
      if (serial !== playbackAttempt || player !== youtubePlayer || requestId !== currentRequestId) return;
      const state = player.getPlayerState?.();
      if (state === window.YT?.PlayerState?.PLAYING) {
        setTvState('playing');
        sendRemoteHeartbeat();
      } else if (actualAutoplayBlock) {
        setTvState('blocked');
        sendRemoteHeartbeat();
      } else {
        setTvState('blocked');
        playbackTitle.textContent = 'Playback has not started.';
        playbackCopy.textContent = 'Press Start on this TV if the video is not playing.';
        videoHint.textContent = 'Automatic playback has not started.';
        sendRemoteHeartbeat();
      }
    }, 15000);
  }
  sendRemoteHeartbeat();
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
  youtubeLoadSerial++;
  loadingVideoId = '';
  launchInProgress = false;

  cancelStart();
  loadedRequestId = '';
  currentVideoId = '';
  currentYoutubeUrl = '';
  currentRequestId = '';
  youtubePlayerReady = false;
  if (!preservePending) pendingPlayRequestId = '';
  hideFallback();
  closeDirectYoutubeWindow();
  try {
    youtubePlayer?.stopVideo?.();
    youtubePlayer?.destroy?.();
  } catch {}
  youtubePlayer = null;
  playerElement.replaceChildren();
  playerElement.classList.add('hidden');
  playbackOverlay.classList.add('hidden');
  empty.classList.remove('hidden');
  setTvState('waiting');
}

// Calling a singer prepares metadata only. The DJ's Start command is the
// moment the YouTube iframe navigates, with autoplay permission from creation.
async function loadVideo(url) {
  const videoId = youtubeVideoId(url);
  if (!videoId) {
    stopVideo(Boolean(pendingPlayRequestId));
    return false;
  }
  if (videoId === currentVideoId && loadedRequestId === currentRequestId) return true;
  const requestId = currentRequestId;
  stopVideo(true);
  currentRequestId = requestId;
  currentVideoId = videoId;
  loadedRequestId = requestId;
  currentYoutubeUrl = 'https://www.youtube.com/watch?v=' + encodeURIComponent(videoId);
  empty.classList.add('hidden');
  playerElement.classList.remove('hidden');
  setTvState('called');
  if (pendingPlayRequestId === requestId) attemptPlayback();
  return true;
}

async function mountYoutubeForStart() {
  if (launchInProgress || !currentVideoId || !currentRequestId) return;
  const videoId = currentVideoId;
  const requestId = currentRequestId;
  const serial = ++youtubeLoadSerial;
  launchInProgress = true;
  loadingVideoId = videoId;

  actualAutoplayBlock = false;
  playRequested = true;
  setTvState('starting');
  const valid = () => serial === youtubeLoadSerial && currentRequestId === requestId &&
    currentVideoId === videoId;
  try {
    await loadYoutubeApi();
    if (!valid()) return;
    // A pause/stop received while the API loads must cancel initial autoplay.
    if (pendingPlayRequestId !== requestId) {
      launchInProgress = false;
      loadingVideoId = '';

      return;
    }
    const iframe = document.createElement('iframe');
    iframe.id = 'karaokeYoutubeMount-' + serial;
    iframe.title = 'YouTube karaoke player';
    iframe.width = '100%';
    iframe.height = '100%';
    iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    const embed = new URL('https://www.youtube.com/embed/' + encodeURIComponent(videoId));
    embed.search = new URLSearchParams({
      enablejsapi: '1', autoplay: '1', playsinline: '1', rel: '0',
      origin: window.location.origin
    }).toString();
    iframe.src = embed.toString();
    playerElement.replaceChildren(iframe);
    youtubePlayer = new window.YT.Player(iframe.id, {
      events: {
        onReady: event => {
          if (!valid()) return;
          youtubePlayer = event.target;
          youtubePlayerReady = true;
          launchInProgress = false;
          loadingVideoId = '';
          if (pendingPlayRequestId === requestId) {
            pendingPlayRequestId = '';
            // If the URL's autoplay already started, do not restart playback.
            if (event.target.getPlayerState?.() === window.YT.PlayerState.PLAYING) {
              setTvState('playing');
            } else attemptPlayback();
          } else if (!playRequested) {
            try { event.target.pauseVideo(); } catch {}
          }
          sendRemoteHeartbeat();
        },
        onStateChange: event => {
          if (!valid()) return;
          const state = Number(event.data);
          if (state === window.YT.PlayerState.PLAYING) {
            if (!playRequested) { try { event.target.pauseVideo(); } catch {} return; }
            clearTimeout(playStartTimer);
            actualAutoplayBlock = false;
            setTvState('playing');
            sendRemoteHeartbeat();
          } else if (state === window.YT.PlayerState.PAUSED &&
            !['stopped','finished','called','blocked','starting'].some(name=>stateBadge.classList.contains(name))) {
            setTvState('paused');
            sendRemoteHeartbeat();
          } else if (state === window.YT.PlayerState.ENDED) {
            cancelStart();
            setTvState('finished');
            sendRemoteHeartbeat();
          }
        },
        onAutoplayBlocked: () => {
          if (!valid() || !playRequested) return;
          if (youtubePlayer?.getPlayerState?.() === window.YT?.PlayerState?.PLAYING) return;
          actualAutoplayBlock = true;
          clearTimeout(playStartTimer);
          setTvState('blocked');
          sendRemoteHeartbeat();
        },
        onError: event => {
          if (!valid()) return;
          cancelStart();
          launchInProgress = false;
          loadingVideoId = '';
          const code = Number(event.data);
          showFallback(code === 100 ? 'This YouTube video is unavailable. Choose another version.' :
            'This YouTube video cannot play inside Karaoke TV. Choose another version.');
          sendRemoteHeartbeat();
        }
      }
    });
  } catch (error) {
    if (!valid()) return;
    launchInProgress = false;
    loadingVideoId = '';
    cancelStart();
    showFallback(error?.message || 'YouTube could not load inside Karaoke TV.');
    sendRemoteHeartbeat();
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
  if (refreshRunning) { refreshQueued = true; return; }
  refreshRunning = true;
  try { await refreshStageOnce(); } finally {
    refreshRunning = false;
    if (refreshQueued) { refreshQueued = false; void refreshStage(); }
  }
}
async function refreshStageOnce() {
  let data, error, persistedControl;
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
    persistedControl = response.data?.control;
  } else {
    const [response, controlResponse] = await Promise.all([supabase
      .from('song_requests')
      .select('id,artist,song,requester_name,status,sort_order,created_at,song_url,karaoke_video_url')
      .eq('event_id', eventId)
      .eq('request_type', 'karaoke')
      .in('status', ['accepted', 'playing'])
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
      supabase.from('events').select('karaoke_control').eq('id',eventId).maybeSingle()
    ]);
    persistedControl = controlResponse.data?.karaoke_control;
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
        attemptPlayback();
      }
    } else {
      videoHint.textContent = 'No YouTube karaoke video is assigned yet. Set one from the DJ Dashboard.';
    }
  }

  // Replay only a recent, matching command. Do not autoplay a merely called singer.
  if (current && persistedControl?.request_id === current.id &&
      persistedControl.event_id === eventId &&
      Math.abs(Date.now() - Number(persistedControl.sent_at)) < 45000) {
    handleKaraokeControl(persistedControl);
  }
  nextSinger.textContent = next?.requester_name || '—';
  nextSong.textContent = next ? `${next.artist} — ${next.song}` : 'Queue is waiting.';
}

function handleKaraokeControl(message) {
  if (!message || !['play', 'pause', 'restart', 'stop'].includes(message.action)) return;
  if (message.event_id !== eventId) return;
  // The same command may arrive by realtime, local storage, and BroadcastChannel.
  const sentAt = Number(message.sent_at) || 0;
  if (lastControl && sentAt && sentAt <= lastControl.sent_at) {
    sendRemoteHeartbeat();
    return;
  }
  lastControl = { action: message.action, request_id: message.request_id, sent_at: sentAt };
  sendRemoteHeartbeat();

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
      attemptPlayback(message.action === 'restart');
    } else {
      pendingPlayRequestId = '';
      cancelStart();
      // Cancel an iframe that has not yet become ready.
      if (launchInProgress) {
        youtubeLoadSerial++;
        launchInProgress = false;
        loadingVideoId = '';
        try { youtubePlayer?.destroy?.(); } catch {}
        youtubePlayer = null;
        playerElement.replaceChildren();
      }
      setTvState(message.action === 'pause' ? 'paused' : 'stopped');
      sendRemoteHeartbeat();
    }
    return;
  }

  if (message.action === 'play' || message.action === 'restart') {
    attemptPlayback(message.action === 'restart');
    return;
  }

  cancelStart();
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
      control_ack: lastControl,
      autoplay_blocked: actualAutoplayBlock,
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

  pollingTimer = setInterval(refreshStage, 2000);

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
  if (!youtubePlayerReady || !youtubePlayer || !currentRequestId) return;
  // Keep the playVideo call synchronous within the actual local user gesture.
  attemptPlayback(false);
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
