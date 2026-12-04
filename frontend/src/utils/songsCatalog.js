const songModules = import.meta.glob('../Songs/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
})

const SONG_METADATA = {
  '8of5w7RgcTc': {
    title: 'Pal Pal',
    artist: 'Afusic & AliSoomroMusic',
    badge: 'LOFI / CHILL',
    categories: ['Romantic'],
  },
  II2EO3Nw4m0: {
    title: 'Badtameez Dil',
    artist: 'Benny Dayal & Shefali Alvares (Pritam)',
    badge: 'PARTY HIT',
    categories: ['Party / Dance'],
  },
  Z5XC7QsiBJU: {
    title: 'Bom Diggy Diggy (Lyrical)',
    artist: 'Zack Knight & Jasmin Walia',
    badge: 'PARTY HIT',
    categories: ['Party / Dance'],
  },
  U4K9guxEix4: {
    title: 'Bom Diggy Diggy',
    artist: 'Zack Knight & Jasmin Walia',
    badge: 'PARTY HIT',
    categories: ['Party / Dance'],
  },
  ruEQPQX90fI: {
    title: 'Character Dheela',
    artist: 'Neeraj Shridhar & Amrita Kak (Pritam)',
    badge: 'BOLLYWOOD',
    categories: ['Party / Dance'],
  },
  ggeegol3Sis: {
    title: 'Dilbar',
    artist: 'Neha Kakkar, Dhvani Bhanushali & Ikka (feat. Nora Fatehi)',
    badge: 'NORA FATEHI',
    categories: ['Nora Fatehi', 'Party / Dance'],
  },
  ov4mxvEltEk: {
    title: 'Dil Jisse Zinda Hain (Lofi Mix)',
    artist: 'Jubin Nautiyal',
    badge: 'LOFI MIX',
    categories: ['Romantic'],
  },
  frIxzllegWg: {
    title: 'Dilliwaali Girlfriend',
    artist: 'Arijit Singh & Sunidhi Chauhan (Pritam)',
    badge: 'ARIJIT PARTY',
    categories: ['Arijit Singh', 'Party / Dance'],
  },
  'IE8OD5FbU-c': {
    title: 'Garmi',
    artist: 'Badshah & Neha Kakkar (feat. Nora Fatehi)',
    badge: 'NORA FATEHI',
    categories: ['Nora Fatehi', 'Party / Dance'],
  },
  e_vl5aFXB4Q: {
    title: 'Akh Lad Jaave',
    artist: 'Badshah, Jubin Nautiyal & Asees Kaur',
    badge: 'PARTY HIT',
    categories: ['Party / Dance'],
  },
  '9LtJYw1eY30': {
    title: 'Kamariya',
    artist: 'Aastha Gill, Divya Kumar & Sachin-Jigar (feat. Nora Fatehi)',
    badge: 'NORA FATEHI',
    categories: ['Nora Fatehi', 'Party / Dance'],
  },
  '1BVgpX4w0Wk': {
    title: 'Gali Gali',
    artist: 'Neha Kakkar (Tanishk Bagchi)',
    badge: 'PARTY HIT',
    categories: ['Party / Dance'],
  },
  hHuG7FIKgtc: {
    title: 'Ishq',
    artist: 'Faheem Abdullah & Rauhan Malik',
    badge: 'ROMANTIC',
    categories: ['Romantic'],
  },
  xvT1jH8B9AM: {
    title: 'Kalyani',
    artist: 'ARJN, KDS, FIFTY4, RONN & Shreya Ghoshal',
    badge: 'ROMANTIC',
    categories: ['Romantic'],
  },
  U2QNhsAgIIE: {
    title: 'Dil Ibaadat Kar Raha Hai',
    artist: 'KK (Pritam)',
    badge: 'KK CLASSIC',
    categories: ['Romantic'],
  },
  KxCjVIFxZNo: {
    title: 'Lat Lag Gayee',
    artist: 'Benny Dayal & Shalmali Kholgade (Pritam)',
    badge: 'PARTY HIT',
    categories: ['Party / Dance'],
  },
  _cPHiwPqbqo: {
    title: 'Coca Cola',
    artist: 'Tony Kakkar, Neha Kakkar & Young Desi',
    badge: 'PARTY HIT',
    categories: ['Party / Dance'],
  },
  FQS7i2z1CoA: {
    title: 'Main Tera Boyfriend',
    artist: 'Arijit Singh & Neha Kakkar',
    badge: 'ARIJIT PARTY',
    categories: ['Arijit Singh', 'Party / Dance'],
  },
  coQ95u7w_18: {
    title: 'Galat Baat Hai',
    artist: 'Neeti Mohan & Javed Ali',
    badge: 'BOLLYWOOD',
    categories: ['Party / Dance'],
  },
  HoCwa6gnmM0: {
    title: 'Nashe Si Chadh Gayi',
    artist: 'Arijit Singh & Caralisa Monteiro (Vishal-Shekhar)',
    badge: 'ARIJIT SINGH',
    categories: ['Arijit Singh', 'Party / Dance'],
  },
  '8RAd-_Qj_ac': {
    title: 'Peelings (Telugu)',
    artist: 'Shankarr Babu Kandukoori & Laxmi Dasa (Pushpa 2)',
    badge: 'TELUGU',
    categories: ['Telugu', 'Party / Dance'],
  },
  'rW9_-dVCmrM': {
    title: 'Saturday Saturday',
    artist: 'Indeep Bakshi, Badshah & Akriti Kakkar',
    badge: 'PARTY HIT',
    categories: ['Party / Dance'],
  },
  kd5KqlmcHNo: {
    title: 'The Breakup Song',
    artist: 'Arijit Singh, Badshah, Jonita Gandhi & Nakash Aziz',
    badge: 'ARIJIT PARTY',
    categories: ['Arijit Singh', 'Party / Dance'],
  },
  '1tVL11ULjYY': {
    title: 'The Humma Song',
    artist: 'A.R. Rahman, Jubin Nautiyal, Shashaa Tirupati & Badshah',
    badge: 'AR RAHMAN',
    categories: ['Party / Dance', 'Romantic'],
  },
  s4YQ6XXPWkg: {
    title: 'Tu Cheez Badi Hai Mast Mast',
    artist: 'Udit Narayan & Neha Kakkar',
    badge: 'BOLLYWOOD',
    categories: ['Party / Dance'],
  },
}

const DEFAULT_NOTES = [261.63, 293.66, 329.63, 392.0, 349.23, 329.63]

function extractYoutubeId(fileName) {
  const match = fileName.match(/\[([A-Za-z0-9_-]+)\]\.mp3$/i)
  return match ? match[1] : null
}

function formatSongTitle(fileName) {
  return fileName
    .replace(/\.mp3$/i, '')
    .replace(/\s*\[[A-Za-z0-9_-]+\]$/, '')
    .replace(/\uFF5C/g, '|')
    .replace(/\uFF1A/g, ':')
    .replace(/\s+/g, ' ')
    .trim()
}

export const SONGS = Object.entries(songModules)
  .map(([filePath, url]) => {
    const fileName = filePath.split('/').pop() || filePath
    return {
      id: fileName,
      fileName,
      ytId: extractYoutubeId(fileName),
      title: formatSongTitle(fileName),
      url,
    }
  })
  .sort((a, b) => a.title.localeCompare(b.title))

export const PLAYER_CATEGORIES = [
  'All',
  'Party / Dance',
  'Nora Fatehi',
  'Arijit Singh',
  'Romantic',
  'Telugu',
]

export const PLAYER_TRACKS = SONGS.map((song, idx) => {
  const meta = (song.ytId && SONG_METADATA[song.ytId]) || {}
  return {
    id: song.id,
    title: meta.title || song.title,
    artist: meta.artist || 'Spotifail Local MP3',
    duration: 210,
    badge: meta.badge || 'MP3',
    categories: meta.categories || ['Party / Dance'],
    audioSrc: song.url,
    notes: DEFAULT_NOTES.map((freq) => freq + (idx % 3) * 12),
  }
})
