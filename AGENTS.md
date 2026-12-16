# Drop My Song — Agent instructions

## Mandatory karaoke catalog rule

Whenever a task requests adding, importing, expanding, or updating karaoke songs, the deliverable is a usable catalog of songs with **working, validated direct YouTube karaoke video URLs**, not a list of titles, search URLs, or an importer alone.

- Every added catalog entry must include the correct artist, song title, and canonical direct video URL (https://www.youtube.com/watch?v=VIDEO_ID).
- Confirm that the video is the intended song and artist, is a genuine karaoke/backing-track version with on-screen lyrics, and does not contain lead vocals. Avoid official music videos, ordinary lyric videos, covers with lead vocals, and unrelated versions.
- Validate via the existing server-side YouTube integration: the video exists, is public and processed, allows embedding, and is not region-restricted in Canada. Keep the API key server-side. Do not guess IDs or accept a URL merely because its syntax is valid.
- Check playback in the actual Karaoke TV player, including the Fire TV flow when available. API eligibility is not proof of successful TV playback. If playback cannot be tested, state that limitation and do not claim it was verified.
- Save validated links to the guest-accessible catalog for the correct event owner. On selection, automatically populate artist, song, and the direct video URL in the guest's karaoke request; ensure that the link persists through submission, DJ approval, and TV playback.
- Keep the catalog alphabetical by artist, then by song title; all genres and languages belong in the same searchable, scrollable list. Do not impose a 50-song display cap. Preserve the manual artist/song request option.
- Deduplicate by normalized artist/title, preserve existing valid approved entries, and never replace a working version with an unverified one.
- Do not label unverified links TV-approved. Exclude missing, invalid, or unverified videos from the verified catalog; keep pending candidates separate. If a check fails or access/quota prevents completion, report the exact verified/imported count and remaining blockers instead of claiming the requested list is complete.
- Perform the requested import yourself using authorized tools when available. Adding a button, importer, or title list is not a substitute for actually populating the catalog. Do not ask the owner to manually run batches as a replacement for the requested work. Respect access restrictions and API quotas; do not bypass security controls.
- Before reporting completion, verify the persisted entries, guest selection/request payload, alphabetical browsing, manual entry, and deployment status. Provide the actual working preview URL for testing before production unless the owner explicitly requests production. Clearly distinguish code committed, deployed, links validated, and playback tested.

## Known outstanding work (2026-12-15)

The master list contains 250 song candidates. A previous update added 23 direct-link candidates to the frontend, but their full TV eligibility/playback has not been confirmed. The approved database catalog was last observed empty. The direct server-side import attempt was blocked; its temporary endpoint was disabled and temporary networking extension removed. Do not present the 250 songs or the 23 candidate links as a completed verified import. Audit existing candidates and complete authorized validation and catalog population before marking this work done.
