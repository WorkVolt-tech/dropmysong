// Curated karaoke suggestions shown to every guest who scans an event QR.
// Suggestions are song ideas, NOT validated YouTube videos. Only the DJ's
// explicitly approved catalog includes a checked karaoke video URL.
export const karaokeSuggestions = Object.freeze([
  // Popular karaoke requests, all in one searchable list.
  { artist: 'Neil Diamond', song: 'Sweet Caroline' },
  { artist: 'ABBA', song: 'Dancing Queen' },
  { artist: 'Queen', song: 'Bohemian Rhapsody' },
  { artist: 'Journey', song: "Don't Stop Believin'" },
  { artist: 'Backstreet Boys', song: 'I Want It That Way' },
  { artist: 'Whitney Houston', song: 'I Wanna Dance With Somebody' },
  { artist: 'Mark Ronson ft. Amy Winehouse', song: 'Valerie' },
  { artist: 'Fugees', song: 'Killing Me Softly' },
  { artist: 'Alicia Keys', song: 'No One' },
  { artist: 'Lady Gaga & Bradley Cooper', song: 'Shallow' },
  { artist: 'Adele', song: 'Someone Like You' },
  { artist: 'Ed Sheeran', song: 'Perfect' },
  { artist: 'Céline Dion', song: 'My Heart Will Go On' },
  { artist: 'John Legend', song: 'All of Me' },
  { artist: 'Elvis Presley', song: "Can't Help Falling in Love" },
  { artist: 'Dolly Parton', song: 'Jolene' },
  { artist: 'Billie Eilish', song: 'Birds of a Feather' },
  { artist: 'Sabrina Carpenter', song: 'Espresso' },
  { artist: 'Chappell Roan', song: 'Pink Pony Club' },
  { artist: 'Édith Piaf', song: 'La Vie en Rose' },
  { artist: 'Teddy Swims', song: 'Lose Control' },
  { artist: 'Chris Stapleton', song: 'Tennessee Whiskey' },
  { artist: 'Carrie Underwood', song: 'Before He Cheats' },
  { artist: 'John Denver', song: 'Take Me Home, Country Roads' },
  { artist: 'Gloria Gaynor', song: 'I Will Survive' },
  { artist: 'Miley Cyrus', song: 'Party in the U.S.A.' },
  { artist: 'Linkin Park', song: 'In the End' },
  { artist: 'Brooks & Dunn', song: 'Neon Moon' },
  { artist: 'Sublime', song: 'Santeria' },
  { artist: 'Garth Brooks', song: 'Friends in Low Places' },
  { artist: 'Keyshia Cole', song: 'Love' },
  { artist: "The B-52's", song: 'Love Shack' },
  { artist: 'Billy Joel', song: 'Piano Man' },
  { artist: 'The Killers', song: 'Mr. Brightside' },
  { artist: 'TLC', song: 'No Scrubs' },
  { artist: 'Johnny Cash', song: 'Ring of Fire' },
  { artist: 'Darius Rucker', song: 'Wagon Wheel' },
  { artist: 'Bon Jovi', song: "Livin' on a Prayer" },
  { artist: 'Kelly Clarkson', song: 'Since U Been Gone' },
  { artist: 'Selena', song: 'Como La Flor' },
  { artist: 'Radiohead', song: 'Creep' },
  { artist: 'a-ha', song: 'Take On Me' },
  { artist: 'HUNTR/X', song: 'Golden' },
  { artist: '4 Non Blondes', song: "What's Up?" },
  { artist: 'Fleetwood Mac', song: 'Dreams' },
  { artist: 'Frank Sinatra', song: 'Fly Me to the Moon' },
  { artist: 'Alicia Keys', song: "If I Ain't Got You" },
  { artist: 'Mario', song: 'Let Me Love You' },
  { artist: 'Vanessa Carlton', song: 'A Thousand Miles' },
  { artist: 'Goo Goo Dolls', song: 'Iris' },
]);

function songKey(row) {
  const normalize = value => String(value || '').normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  return `${normalize(row.artist)}|${normalize(row.song)}`;
}

/**
 * Merge public song ideas with the DJ's actual approved video catalog.
 * An approved row with the same song replaces the suggestion, carrying
 * the real validated URL. Never label an unapproved idea "TV ready".
 */
export function mergeKaraokeCatalog(approved = []) {
  const entries = new Map();
  karaokeSuggestions.forEach((row, index) => {
    entries.set(songKey(row), {
      ...row,
      id: `karaoke-suggestion-${index + 1}`,
      video_url: '',
      approved: false,
    });
  });
  (approved || []).forEach(row => {
    if (!row?.artist || !row?.song) return;
    const key = songKey(row);
    entries.set(key, {
      id: row.id || `karaoke-approved-${entries.size + 1}`,
      artist: row.artist,
      song: row.song,
      video_url: row.video_url || '',
      approved: Boolean(row.video_url),
    });
  });
  return Array.from(entries.values());
}
