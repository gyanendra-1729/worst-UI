import { SONGS } from '../utils/songsCatalog'

const coverModules = import.meta.glob('../assets/covers/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
})

const COVERS_BY_ID = Object.fromEntries(
  Object.entries(coverModules).map(([path, url]) => {
    const id = path.split('/').pop()?.replace(/\.jpg$/i, '') || ''
    return [id, url]
  })
)

/**
 * Curated metadata keyed by YouTube video ID embedded in each src/Songs/*.mp3 filename.
 * Ensures clean song names, artist names, movie/album tags, and accurate durations.
 */
const SONG_METADATA = {
  '8of5w7RgcTc': {
    title: 'Pal Pal',
    artist: 'Afusic & AliSoomroMusic',
    album: 'Single (2025)',
    duration: 147,
    section: 'recommended',
    badge: 'SAD BOI HOURS',
  },
  II2EO3Nw4m0: {
    title: 'Badtameez Dil',
    artist: 'Benny Dayal & Shefali Alvares (Pritam)',
    album: 'Yeh Jawaani Hai Deewani',
    duration: 271,
    section: 'nobody',
    badge: 'WEDDING DJ CURSE',
  },
  Z5XC7QsiBJU: {
    title: 'Bom Diggy Diggy (Lyrical)',
    artist: 'Zack Knight & Jasmin Walia',
    album: 'Single Mix',
    duration: 202,
    section: 'nobody',
    badge: 'DUPLICATE TRACK #1',
  },
  U4K9guxEix4: {
    title: 'Bom Diggy Diggy',
    artist: 'Zack Knight & Jasmin Walia',
    album: 'Sonu Ke Titu Ki Sweety',
    duration: 198,
    section: 'recommended',
    badge: 'LOUD CLUB BASS',
  },
  ruEQPQX90fI: {
    title: 'Character Dheela',
    artist: 'Neeraj Shridhar & Amrita Kak (Pritam)',
    album: 'Ready',
    duration: 217,
    section: 'nobody',
    badge: '2011 BANGER',
  },
  ggeegol3Sis: {
    title: 'Dilbar',
    artist: 'Neha Kakkar, Dhvani Bhanushali & Ikka',
    album: 'Satyameva Jayate',
    duration: 198,
    section: 'recommended',
    badge: 'NORA FATEHI MIX',
  },
  ov4mxvEltEk: {
    title: 'Dil Jisse Zinda Hain (Lofi)',
    artist: 'Jubin Nautiyal & SR Lofi',
    album: 'Slowed + Reverb Torture',
    duration: 255,
    section: 'recommended',
    badge: 'SLOWED + CRYING',
  },
  frIxzllegWg: {
    title: 'Dilliwaali Girlfriend',
    artist: 'Arijit Singh & Sunidhi Chauhan',
    album: 'Yeh Jawaani Hai Deewani',
    duration: 157,
    section: 'nobody',
    badge: 'CHAOS BARAAT',
  },
  'IE8OD5FbU-c': {
    title: 'Garmi',
    artist: 'Badshah & Neha Kakkar',
    album: 'Street Dancer 3D',
    duration: 277,
    section: 'nobody',
    badge: 'HAYE GARMI',
  },
  'e_vl5aFXB4Q': {
    title: 'Akh Lad Jaave',
    artist: 'Badshah, Jubin Nautiyal & Asees Kaur',
    album: 'Loveyatri',
    duration: 181,
    section: 'recommended',
    badge: 'BASS BOOSTED',
  },
  '9LtJYw1eY30': {
    title: 'Kamariya',
    artist: 'Aastha Gill, Divya Kumar & Sachin-Jigar',
    album: 'Stree',
    duration: 183,
    section: 'nobody',
    badge: 'SPOOKY DANCE',
  },
  '1BVgpX4w0Wk': {
    title: 'Gali Gali',
    artist: 'Neha Kakkar & Tanishk Bagchi',
    album: 'KGF Chapter 1',
    duration: 187,
    section: 'recommended',
    badge: 'NEON REMIX',
  },
  hHuG7FIKgtc: {
    title: 'Ishq',
    artist: 'Faheem Abdullah, Rauhan Malik & Amir Ameer',
    album: 'Lost;Found',
    duration: 228,
    section: 'recommended',
    badge: '3AM HEARTBREAK',
  },
  xvT1jH8B9AM: {
    title: 'Kalyani',
    artist: 'ARJN, KDS, FIFTY4, RONN & Shreya Ghoshal',
    album: 'Kalyani Single',
    duration: 287,
    section: 'recommended',
    badge: 'CERTIFIED LOUD',
  },
  U2QNhsAgIIE: {
    title: 'Dil Ibaadat',
    artist: 'KK & Pritam',
    album: 'Tum Mile',
    duration: 333,
    section: 'recommended',
    badge: 'MAXIMUM NOSTALGIA',
  },
  KxCjVIFxZNo: {
    title: 'Lat Lag Gayee',
    artist: 'Benny Dayal & Shalmali Kholgade (Pritam)',
    album: 'Race 2',
    duration: 247,
    section: 'nobody',
    badge: '2013 PARTY TAX',
  },
  _cPHiwPqbqo: {
    title: 'Coca Cola',
    artist: 'Tony Kakkar, Neha Kakkar & Young Desi',
    album: 'Luka Chuppi',
    duration: 192,
    section: 'nobody',
    badge: 'TONY KAKKAR ALERT',
  },
  FQS7i2z1CoA: {
    title: 'Main Tera Boyfriend',
    artist: 'Arijit Singh, Neha Kakkar & Meet Bros',
    album: 'Raabta',
    duration: 189,
    section: 'nobody',
    badge: 'REQUESTED CHAOS',
  },
  coQ95u7w_18: {
    title: 'Galat Baat Hai',
    artist: 'Neeraj Shridhar & Javed Ali',
    album: 'Main Tera Hero',
    duration: 222,
    section: 'nobody',
    badge: 'WRONG CHOICE',
  },
  HoCwa6gnmM0: {
    title: 'Nashe Si Chadh Gayi',
    artist: 'Arijit Singh & Vishal-Shekhar',
    album: 'Befikre',
    duration: 228,
    section: 'recommended',
    badge: 'FRENCH ACCORDION',
  },
  '8RAd-_Qj_ac': {
    title: 'Peelings (Telugu)',
    artist: 'Shankarr Babu Kandukoori & Laxmi Dasa (DSP)',
    album: 'Pushpa 2: The Rule',
    duration: 251,
    section: 'nobody',
    badge: 'TELUGU MAX VOLUME',
  },
  'rW9_-dVCmrM': {
    title: 'Saturday Saturday',
    artist: 'Badshah, Indeep Bakshi & Akriti Kakkar',
    album: 'Humpty Sharma Ki Dulhania',
    duration: 183,
    section: 'nobody',
    badge: 'TUESDAY NIGHT',
  },
  kd5KqlmcHNo: {
    title: 'The Breakup Song',
    artist: 'Arijit Singh, Badshah, Jonita Gandhi & Nakash Aziz',
    album: 'Ae Dil Hai Mushkil',
    duration: 212,
    section: 'recommended',
    badge: 'CRY & DANCE',
  },
  '1tVL11ULjYY': {
    title: 'The Humma Song',
    artist: 'A.R. Rahman, Badshah, Tanishk & Jubin Nautiyal',
    album: 'OK Jaanu',
    duration: 195,
    section: 'nobody',
    badge: 'UNSOLICITED REMAKE',
  },
  s4YQ6XXPWkg: {
    title: 'Tu Cheez Badi Hai Mast Mast',
    artist: 'Udit Narayan & Neha Kakkar',
    album: 'Machine',
    duration: 221,
    section: 'nobody',
    badge: 'CURSED CLASSIC',
  },
}

function extractVideoId(fileName) {
  const match = fileName.match(/\[([A-Za-z0-9_-]+)\]\.mp3$/i)
  return match ? match[1] : ''
}

export const PLAYER_SONGS = SONGS.map((song, index) => {
  const videoId = extractVideoId(song.fileName)
  const meta = SONG_METADATA[videoId]
  const fallbackParts = song.title.split('|').map((part) => part.trim())

  return {
    id: song.id,
    videoId,
    index,
    title: meta?.title || fallbackParts[0] || song.title,
    artist: meta?.artist || fallbackParts[1] || 'Unknown Victims',
    album: meta?.album || 'Spotifail Curated Torture',
    duration: meta?.duration || 210,
    section: meta?.section || (index % 2 === 0 ? 'recommended' : 'nobody'),
    badge: meta?.badge || '12 KBPS AUDIO',
    audioSrc: song.url,
    coverSrc: COVERS_BY_ID[videoId] || '',
  }
})
