import { createClient } from 'npm:@supabase/supabase-js@2.95.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function getDefaultKey(jsonName: string, legacyName: string) {
  const legacy = Deno.env.get(legacyName);
  if (legacy) return legacy;
  const raw = Deno.env.get(jsonName);
  if (!raw) return '';
  try {
    const parsed = JSON.parse(raw);
    return parsed.default || Object.values(parsed)[0] || '';
  } catch {
    return '';
  }
}

async function requireUser(req: Request) {
  const auth = req.headers.get('authorization') || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) throw new Error('AUTH_REQUIRED');

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceRoleKey = getDefaultKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) throw new Error('SERVER_AUTH_MISSING');

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) throw new Error('AUTH_REQUIRED');
  return data.user;
}

async function youtube(path: string, params: Record<string, string>) {
  const key = Deno.env.get('DMS_YOUTUBE_API_KEY') || '';
  if (!key) throw new Error('YOUTUBE_KEY_MISSING');

  const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  Object.entries({ ...params, key }).forEach(([name, value]) => url.searchParams.set(name, value));

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    console.error('YouTube API error', response.status, data);
    const message = data?.error?.message || `YouTube API request failed (${response.status})`;
    const error: any = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

function availableInCanada(item: any) {
  const region = item?.contentDetails?.regionRestriction;
  return (!Array.isArray(region?.allowed) || region.allowed.includes('CA')) &&
    (!Array.isArray(region?.blocked) || !region.blocked.includes('CA'));
}

async function videoDetails(ids: string[]) {
  if (!ids.length) return [];
  const data = await youtube('videos', {
    part: 'snippet,status,contentDetails',
    id: ids.join(','),
  });

  return (data.items || []).map((item: any) => ({
    video_id: item.id,
    title: item.snippet?.title || 'YouTube video',
    channel: item.snippet?.channelTitle || '',
    thumbnail:
      item.snippet?.thumbnails?.medium?.url ||
      item.snippet?.thumbnails?.high?.url ||
      item.snippet?.thumbnails?.default?.url ||
      '',
    duration: item.contentDetails?.duration || '',
    embeddable: item?.status?.embeddable === true,
    available_in_canada: availableInCanada(item),
    privacy_status: item.status?.privacyStatus || '',
    upload_status: item.status?.uploadStatus || '',
    url: `https://www.youtube.com/watch?v=${item.id}`,
  }));
}

async function validatedVideoDetails(ids: string[]) {
  const items = await videoDetails(ids);
  return items.filter((item: any) =>
    item.embeddable === true &&
    item.privacy_status === 'public' &&
    item.upload_status === 'processed' && item.available_in_canada === true
  );
}

function normalizedWords(text: string) {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// YouTube has no built-in karaoke-only flag. Require a recognizable karaoke
// version in the title, an explicit backing-track label, or a karaoke publisher.
// An ordinary video is never accepted just because the search query said karaoke.
function isKaraokeVideo(video: { title?: string; channel?: string }) {
  const title = normalizedWords(video.title || '');
  const channel = normalizedWords(video.channel || '');
  if (/\b(reaction|tutorial|how to|review|prank|challenge|lesson|explained|live concert|live performance)\b/.test(title)) return false;
  if (/\b(official music video|official video|original music video|lyric video|lyrics video)\b/.test(title)
      && !/\bkaraoke\b/.test(title)) return false;

  const explicitKaraoke = /\bkaraoke\b/.test(title);
  const backingTrack = /\b(backing track|instrumental with lyrics|instrumental lyrics|sing along instrumental|minus one vocals)\b/.test(title);
  const karaokePublisher = /\b(karaoke|karafun|sing king|zoom karaoke|party tyme|the karaoke channel)\b/.test(channel);
  return explicitKaraoke || backingTrack || karaokePublisher;
}

export default {
  async fetch(req: Request) {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

    try {
      await requireUser(req);
    } catch (error: any) {
      if (error?.message === 'AUTH_REQUIRED') return json({ error: 'Sign in to the DJ Dashboard first.' }, 401);
      return json({ error: 'Could not verify DJ session.' }, 500);
    }

    let body: { action?: string; query?: string; video_id?: string } = {};
    try {
      body = await req.json();
    } catch {
      return json({ error: 'Invalid request body' }, 400);
    }

    try {
      const action = body.action === 'validate' ? 'validate' : 'search';

      if (action === 'validate') {
        const videoId = (body.video_id || '').trim();
        if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
          return json({ error: 'Invalid YouTube video ID' }, 400);
        }

        const items = await videoDetails([videoId]);
        const video = items[0] || null;
        const available = !!video
          && video.privacy_status !== 'private'
          && video.upload_status !== 'deleted'
          && video.upload_status !== 'rejected';

        if (!available) {
          return json({
            valid: false,
            available: false,
            embeddable: false,
            error: 'This YouTube video is unavailable or private.',
          });
        }

        return json({
          valid: true,
          available: true,
          embeddable: video.embeddable === true,
          karaoke_only: isKaraokeVideo(video),
          video,
        });
      }

      const query = (body.query || '').trim().slice(0, 180);
      if (!query) return json({ error: 'Search query is required' }, 400);

      // Enforce the karaoke search term even when the DJ edits the search box.
      // Fetch more candidates, then return only recognizable karaoke versions.
      const karaokeQuery = `${query.replace(/\bkaraok[eé]\b/gi, '').trim()} karaoke`.trim();
      const search = await youtube('search', {
        part: 'snippet',
        type: 'video',
        maxResults: '30',
        q: karaokeQuery,
        videoEmbeddable: 'true',
        videoSyndicated: 'true',
        regionCode: 'CA',
        safeSearch: 'moderate',
        order: 'relevance',
      });

      const ids = (search.items || [])
        .map((item: any) => item?.id?.videoId)
        .filter(Boolean);

      const validated = await validatedVideoDetails(ids);
      const rank = new Map(ids.map((id: string, index: number) => [id, index]));
      const karaokeOnly = validated
        .filter(isKaraokeVideo)
        .sort((a: any, b: any) => (rank.get(a.video_id) ?? 999) - (rank.get(b.video_id) ?? 999))
        .slice(0, 8);

      return json({
        query,
        results: karaokeOnly,
        karaoke_only: true,
        filtered_for_embedding: true,
      });
    } catch (error: any) {
      console.error('youtube-search function error', error);
      if (error?.message === 'YOUTUBE_KEY_MISSING') {
        return json({ error: 'YouTube API key is not configured in Supabase.' }, 500);
      }
      return json({ error: error?.message || 'YouTube search failed.' }, error?.status || 500);
    }
  },
};
