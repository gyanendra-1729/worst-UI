import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PLAYER_SONGS } from '../data/playerSongs'
import InfiniteVolumeOfMisery from './InfiniteVolumeOfMisery'
import screamingCatImg from '../assets/screaming-cat.jpg'
import vinylRecordImg from '../assets/vinyl-record.svg'
import dancingSkeletonImg from '../assets/dancing-skeleton.svg'
import './MusicPlayer.css'

const LOGO_TEXT = 'SpOtIfAiL™'
const RAINBOW_COLORS = [
  '#FF0000',
  '#FFFF00',
  '#00FF00',
  '#00FFFF',
  '#FF00FF',
  '#FF6600',
  '#9900FF',
]

const CARD_THEMES = [
  { bg: '#ff00ff', text: '#ffff00', sub: '#ffffff', border: '6px dashed #00ff00', font: 'comic', rot: -2.8, span: 'normal', imgH: 132 },
  { bg: '#00ffff', text: '#000000', sub: '#660099', border: '5px ridge #ff0000', font: 'impact', rot: 2.3, span: 'tall', imgH: 158 },
  { bg: '#ffff00', text: '#0000ff', sub: '#990000', border: '7px dotted #9900ff', font: 'times', rot: -1.6, span: 'wide', imgH: 122 },
  { bg: '#00ff00', text: '#000000', sub: '#8800aa', border: '6px double #ff00ff', font: 'comic', rot: 3.1, span: 'normal', imgH: 146 },
  { bg: '#ff6600', text: '#000000', sub: '#ffff00', border: '5px groove #00ffff', font: 'impact', rot: -3.2, span: 'tall', imgH: 164 },
  { bg: '#9900ff', text: '#00ff00', sub: '#ffffff', border: '6px outset #ffff00', font: 'times', rot: 1.7, span: 'normal', imgH: 128 },
  { bg: '#ff0000', text: '#ffff00', sub: '#00ffff', border: '5px dashed #ffffff', font: 'comic', rot: -2.1, span: 'wide', imgH: 140 },
]

const SARCASTIC_CAT_QUIPS = [
  'YOU SURVIVED LOGIN FOR THIS?!',
  'OH GREAT, ANOTHER QUESTIONABLE CLICK.',
  'MY HEADPHONES ARE NOISE-CANCELLING YOUR TASTE.',
  'ARE YOUR EARS OKAY? BLINK TWICE.',
  'THIS PLAYLIST VIOLATES THE GENEVA CONVENTION.',
  'YOU SLID RIGHT FOR QUIETER. COWARD.',
]

const SIDEBAR_NAV_ITEMS = [
  { id: 'recommended', label: '🤮 Recommended Against Taste', target: 'section-recommended', cls: 'mp-snav--1' },
  { id: 'nobody', label: '🚫 Songs Nobody Asked For', target: 'section-nobody', cls: 'mp-snav--2' },
  { id: 'recent', label: '💀 Recently Suffered', target: 'section-recent', cls: 'mp-snav--3' },
  { id: 'painlist', label: '🔥 My Painlist', target: 'section-painlist', cls: 'mp-snav--4' },
  { id: 'request', label: '➕ Request Good Song (Denied)', action: 'request', cls: 'mp-snav--5' },
  { id: 'chaos', label: '🎲 Ruin My Queue', action: 'random', cls: 'mp-snav--6' },
]

const FAKE_ADS = [
  {
    id: 'ad-search',
    badge: 'SPONSORED NOISE',
    headline: 'FREE EARPLUGS!!',
    body: '(Out of stock since 2004. Good luck.)',
    cls: 'mp-ad--search',
  },
  {
    id: 'ad-sidebar',
    badge: 'POPUP ALERT',
    headline: 'CONGRATS VICTIM #-4,812!',
    body: 'Click to claim 0 free skips & a complimentary mattress jingle!',
    cls: 'mp-ad--sidebar',
  },
  {
    id: 'ad-mid',
    badge: 'SPOTIFAIL PLATINUM',
    headline: 'PAY ₹9,999/MIN FOR MONO SOUND!',
    body: 'Why suffer in stereo when one speaker can hurt twice as much?',
    cls: 'mp-ad--mid',
  },
  {
    id: 'ad-bottom-side',
    badge: 'DOCTOR WARNING',
    headline: '99% BUFFERING, 1% REGRET',
    body: 'Your headphones called. They want hazard pay.',
    cls: 'mp-ad--bottom-side',
  },
]

function formatSeconds(total) {
  const safe = Math.max(0, Math.floor(Number(total) || 0))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`
}

function getCatSpeech({
  isPlaying,
  effectiveVolume,
  searchQuery,
  catQuipIdx,
  isReversed,
  isKnobEscaped,
}) {
  if (catQuipIdx > 0) {
    return SARCASTIC_CAT_QUIPS[catQuipIdx % SARCASTIC_CAT_QUIPS.length]
  }
  if (isKnobEscaped) {
    return 'HAHAHA!! THE VOLUME KNOB ESCAPED!! GO CATCH IT, HUMAN!!'
  }
  if (searchQuery.trim()) {
    return `SEARCHING FOR "${searchQuery.toUpperCase()}"? BOLD OF YOU TO ASSUME WE HAVE STANDARDS.`
  }
  if (isReversed) {
    return 'BACKWARDS MODE?! HONESTLY IT SOUNDS BETTER THIS WAY.'
  }
  if (effectiveVolume >= 80) {
    return 'YOU SLID LEFT! NOW THE NEIGHBORS ARE CRYING TOO!'
  }
  if (isPlaying) {
    return 'YES, THIS REALLY IS PLAYING ON PURPOSE.'
  }
  return SARCASTIC_CAT_QUIPS[0]
}

export function MusicPlayer({ user, onLogout, onBackHome }) {
  const [currentSongId, setCurrentSongId] = useState(PLAYER_SONGS[0]?.id || '')
  const [isPlaying, setIsPlaying] = useState(false)
  const [isReversed, setIsReversed] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [volume, setVolume] = useState(0.3)
  const [isMuted, setIsMuted] = useState(false)
  const [isKnobEscaped, setIsKnobEscaped] = useState(false)
  const [durationsById, setDurationsById] = useState({})
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [recentIds, setRecentIds] = useState(() =>
    PLAYER_SONGS.slice(0, 4).map((song) => song.id)
  )
  const [painlistIds, setPainlistIds] = useState(() =>
    PLAYER_SONGS.slice(4, 8).map((song) => song.id)
  )
  const [adsEndured, setAdsEndured] = useState(1)
  const [catQuipIdx, setCatQuipIdx] = useState(0)
  const [requestPopupOpen, setRequestPopupOpen] = useState(false)
  const [statusMessage, setStatusMessage] = useState(
    `Dashboard armed with ${PLAYER_SONGS.length} loud MP3s. Nobody is safe.`
  )

  const audioRef = useRef(null)

  const currentSong = useMemo(
    () => PLAYER_SONGS.find((song) => song.id === currentSongId) || PLAYER_SONGS[0],
    [currentSongId]
  )

  const currentDuration =
    durationsById[currentSong?.id] ?? currentSong?.duration ?? 180
  const effectiveVolume = Math.round(volume * 100)

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const matchingSongs = useMemo(() => {
    if (!normalizedQuery) return PLAYER_SONGS
    return PLAYER_SONGS.filter((song) => {
      const haystack = `${song.title} ${song.artist} ${song.album} ${song.badge}`.toLowerCase()
      return haystack.includes(normalizedQuery)
    })
  }, [normalizedQuery])

  const matchingIdSet = useMemo(
    () => new Set(matchingSongs.map((song) => song.id)),
    [matchingSongs]
  )

  const recommendedSongs = useMemo(
    () =>
      PLAYER_SONGS.filter(
        (song) => song.section === 'recommended' && matchingIdSet.has(song.id)
      ),
    [matchingIdSet]
  )

  const nobodySongs = useMemo(
    () =>
      PLAYER_SONGS.filter(
        (song) => song.section === 'nobody' && matchingIdSet.has(song.id)
      ),
    [matchingIdSet]
  )

  const recentlySufferedSongs = useMemo(
    () =>
      recentIds
        .map((id) => PLAYER_SONGS.find((song) => song.id === id))
        .filter((song) => song && matchingIdSet.has(song.id)),
    [recentIds, matchingIdSet]
  )

  const painlistSongs = useMemo(
    () =>
      painlistIds
        .map((id) => PLAYER_SONGS.find((song) => song.id === id))
        .filter((song) => song && matchingIdSet.has(song.id)),
    [painlistIds, matchingIdSet]
  )

  // Sync HTML5 audio volume (clamped 0..1) and emergency mute
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, volume))
      audioRef.current.muted = isMuted
    }
  }, [volume, isMuted])

  const handleEscapeStateChange = useCallback((escaped) => {
    setIsKnobEscaped(escaped)
    if (escaped) {
      setCatQuipIdx(0)
    }
  }, [])

  const handleVolumeStatusNotice = useCallback((msg) => {
    setStatusMessage(msg)
  }, [])

  // Sync HTML5 audio play/pause when track or playing state changes
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !currentSong?.audioSrc) return

    if (isPlaying) {
      audio.play().catch((err) => {
        if (err?.name !== 'AbortError') {
          setIsPlaying(false)
          setStatusMessage(
            `Browser paused autoplay for "${currentSong.title}". Click PLAY in the purple bar!`
          )
        }
      })
    } else {
      audio.pause()
    }
  }, [isPlaying, currentSong?.id, currentSong?.audioSrc, currentSong?.title])

  const playSong = (song) => {
    if (!song) return
    setCatQuipIdx(0)

    if (song.id === currentSong?.id) {
      const next = !isPlaying
      setIsPlaying(next)
      setStatusMessage(
        next
          ? `Now blasting: "${song.title}" by ${song.artist}`
          : `Paused "${song.title}". Temporary mercy granted.`
      )
      return
    }

    setCurrentSongId(song.id)
    setElapsed(0)
    setIsPlaying(true)
    setRecentIds((prev) => [song.id, ...prev.filter((id) => id !== song.id)].slice(0, 8))
    setStatusMessage(`Now inflicting: "${song.title}" — ${song.artist}`)
  }

  const handleTogglePlay = () => {
    if (!currentSong) return
    setCatQuipIdx(0)
    const next = !isPlaying
    setIsPlaying(next)
    setStatusMessage(
      next
        ? `Now blasting: "${currentSong.title}" (${effectiveVolume}% volume)`
        : `Paused "${currentSong.title}". Your ears say thank you.`
    )
  }

  const handleStepTrack = (direction) => {
    const pool = matchingSongs.length > 0 ? matchingSongs : PLAYER_SONGS
    if (pool.length === 0) return
    const currentIdx = pool.findIndex((song) => song.id === currentSong?.id)
    const baseIdx = currentIdx === -1 ? 0 : currentIdx
    const nextIdx = (baseIdx + direction + pool.length) % pool.length
    const nextSong = pool[nextIdx]
    setCurrentSongId(nextSong.id)
    setElapsed(0)
    setIsPlaying(true)
    setRecentIds((prev) =>
      [nextSong.id, ...prev.filter((id) => id !== nextSong.id)].slice(0, 8)
    )
    setStatusMessage(`Skipped to "${nextSong.title}" by ${nextSong.artist}`)
  }

  const handleTogglePainlist = (song) => {
    const exists = painlistIds.includes(song.id)
    setPainlistIds((prev) =>
      exists ? prev.filter((id) => id !== song.id) : [song.id, ...prev]
    )
    setStatusMessage(
      exists
        ? `Removed "${song.title}" from My Painlist.`
        : `Added "${song.title}" to My Painlist. Why would you do that?`
    )
  }

  const handleSearchChange = (event) => {
    const value = event.target.value
    setSearchInput(value)
    setSearchQuery(value)
    setCatQuipIdx(0)
  }

  const handleDontSearchSubmit = (event) => {
    event.preventDefault()
    setSearchQuery(searchInput)
    setCatQuipIdx(0)
    if (!searchInput.trim()) {
      setStatusMessage(
        `I TOLD YOU NOT TO SEARCH! Showing all ${PLAYER_SONGS.length} questionable tracks anyway.`
      )
      return
    }
    const count = PLAYER_SONGS.filter((song) => {
      const haystack = `${song.title} ${song.artist} ${song.album} ${song.badge}`.toLowerCase()
      return haystack.includes(searchInput.trim().toLowerCase())
    }).length
    setStatusMessage(
      count > 0
        ? `YOU PRESSED "DON’T SEARCH" ANYWAY! Found ${count} regrettable match${count === 1 ? '' : 'es'} for "${searchInput.trim()}".`
        : `NO RESULTS FOR "${searchInput.trim()}". Even Spotifail has limits.`
    )
  }

  const handleClearSearch = () => {
    setSearchInput('')
    setSearchQuery('')
    setStatusMessage(`Search cleared. All ${PLAYER_SONGS.length} songs restored.`)
  }

  const handleSeek = (event) => {
    const nextTime = Number(event.target.value)
    setElapsed(nextTime)
    if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
      audioRef.current.currentTime = nextTime
    }
  }

  const handleSidebarNav = (item) => {
    if (item.action === 'request') {
      setRequestPopupOpen(true)
      return
    }
    if (item.action === 'random') {
      const currentIdx = PLAYER_SONGS.findIndex((song) => song.id === currentSong?.id)
      const chaosIdx =
        ((currentIdx === -1 ? 0 : currentIdx) + 7 + adsEndured) % PLAYER_SONGS.length
      playSong(PLAYER_SONGS[chaosIdx])
      return
    }
    if (item.target) {
      const el = document.getElementById(item.target)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
      setStatusMessage(`Jumped awkwardly to "${item.label}".`)
    }
  }

  const handleAdClick = (ad) => {
    setAdsEndured((prev) => prev + 1)
    setStatusMessage(`AD CLICKED: "${ad.headline}" — ${ad.body} (Ads endured: ${adsEndured + 1})`)
  }

  const handleAudioLoadedMetadata = () => {
    const audio = audioRef.current
    if (!audio || !currentSong) return
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      setDurationsById((prev) => ({
        ...prev,
        [currentSong.id]: Math.round(audio.duration),
      }))
    }
  }

  const handleAudioTimeUpdate = () => {
    const audio = audioRef.current
    if (!audio) return
    setElapsed(Math.floor(audio.currentTime))
  }

  const catMainSpeech = getCatSpeech({
    isPlaying,
    effectiveVolume,
    searchQuery,
    catQuipIdx,
    isReversed,
    isKnobEscaped,
  })

  const displayTitle = isReversed
    ? (currentSong?.title || '').split('').reverse().join('')
    : currentSong?.title || 'No Song Selected'

  const renderSongCard = (song, cardIdx, sectionTag) => {
    const theme = CARD_THEMES[(song.index + cardIdx) % CARD_THEMES.length]
    const isActive = song.id === currentSong?.id
    const inPainlist = painlistIds.includes(song.id)
    const duration = durationsById[song.id] ?? song.duration

    return (
      <article
        key={`${sectionTag}-${song.id}`}
        className={`mp-song-card mp-song-card--${theme.font} mp-song-card--${theme.span} ${
          isActive ? 'mp-song-card--active' : ''
        }`}
        style={{
          backgroundColor: theme.bg,
          color: theme.text,
          border: theme.border,
          transform: `rotate(${theme.rot}deg)`,
        }}
      >
        <div className="mp-card-top-row">
          <span className="mp-card-badge">{song.badge}</span>
          <span className="mp-card-time">{formatSeconds(duration)}</span>
        </div>

        <div
          className="mp-card-cover-wrap"
          style={{ height: `${theme.imgH}px` }}
          onClick={() => playSong(song)}
        >
          {song.coverSrc ? (
            <img
              src={song.coverSrc}
              alt={`${song.title} album cover`}
              className="mp-card-cover"
              loading="lazy"
            />
          ) : (
            <div className="mp-card-cover-fallback">NO COVER</div>
          )}
          <span className="mp-card-play-badge">
            {isActive && isPlaying ? '⏸ PLAYING' : '▶ PLAY'}
          </span>
        </div>

        <div className="mp-card-body">
          <h3 className="mp-card-title">{song.title}</h3>
          <p className="mp-card-artist" style={{ color: theme.sub }}>
            {song.artist}
          </p>
          <p className="mp-card-album">{song.album}</p>
        </div>

        <div className="mp-card-actions">
          <button
            type="button"
            className="mp-card-btn mp-card-btn--play"
            onClick={() => playSong(song)}
          >
            {isActive && isPlaying ? '⏸ PAUSE' : '▶ TORTURE PLAY'}
          </button>
          <button
            type="button"
            className={`mp-card-btn mp-card-btn--pain ${inPainlist ? 'mp-card-btn--saved' : ''}`}
            onClick={() => handleTogglePainlist(song)}
          >
            {inPainlist ? '✓ IN PAINLIST' : '+ PAINLIST'}
          </button>
        </div>
      </article>
    )
  }

  return (
    <div className="mp-shell">
      {/* Hidden Real HTML5 Audio Element */}
      <audio
        ref={audioRef}
        src={currentSong?.audioSrc}
        preload="metadata"
        onLoadedMetadata={handleAudioLoadedMetadata}
        onTimeUpdate={handleAudioTimeUpdate}
        onEnded={() => handleStepTrack(1)}
      />

      {/* Floating Musical Notes, Rotating Vinyl Records & Dancing Skeletons */}
      <div className="mp-decor-layer" aria-hidden="true">
        <span className="mp-note mp-note--1">♪</span>
        <span className="mp-note mp-note--2">♫</span>
        <span className="mp-note mp-note--3">♬</span>
        <span className="mp-note mp-note--4">♩</span>
        <span className="mp-note mp-note--5">♯</span>

        <img
          src={vinylRecordImg}
          alt=""
          className="mp-floating-vinyl mp-floating-vinyl--1"
        />
        <img
          src={vinylRecordImg}
          alt=""
          className="mp-floating-vinyl mp-floating-vinyl--2"
        />
        <img
          src={dancingSkeletonImg}
          alt=""
          className="mp-dancing-skeleton mp-dancing-skeleton--1"
        />
        <img
          src={dancingSkeletonImg}
          alt=""
          className="mp-dancing-skeleton mp-dancing-skeleton--2"
        />
        <img
          src={dancingSkeletonImg}
          alt=""
          className="mp-dancing-skeleton mp-dancing-skeleton--3"
        />
      </div>

      {/* Bright Yellow Navigation Header (Brand Consistency) */}
      <header className="mp-nav-header">
        <div className="mp-nav-inner">
          <div className="mp-brand-cluster">
            <div className="mp-logo-spin" aria-label="Spotifail logo">
              {LOGO_TEXT.split('').map((ch, idx) => (
                <span
                  key={`mplogo-${idx}`}
                  style={{ color: RAINBOW_COLORS[idx % RAINBOW_COLORS.length] }}
                >
                  {ch}
                </span>
              ))}
            </div>
            <div className="mp-win98-tag">
              VICTIM: <strong>{user?.username || 'Anonymous'}</strong>
              {user?.email ? ` (${user.email})` : ''}
            </div>
          </div>

          <nav className="mp-top-nav-links" aria-label="Chaotic top navigation">
            <a href="#section-recommended" className="mp-nav-link mp-nav-link--a">
              Taste Crimes
            </a>
            <a href="#section-nobody" className="mp-nav-link mp-nav-link--b">
              Unsolicited Hits
            </a>
            <a href="#section-painlist" className="mp-nav-link mp-nav-link--c">
              Painlist ({painlistIds.length})
            </a>
          </nav>

          <div className="mp-header-actions">
            {onBackHome && (
              <button
                type="button"
                className="mp-header-btn mp-header-btn--home"
                onClick={onBackHome}
              >
                🏠 HOME
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                className="mp-header-btn mp-header-btn--logout"
                onClick={onLogout}
              >
                🚪 LOG OUT (FREEDOM)
              </button>
            )}
          </div>
        </div>

        <div className="mp-marquee-bar" role="region" aria-label="Audio warning">
          <div className="mp-marquee-track">
            <span>
              ⚠ SPOTIFAIL™ CARNIVAL EDITION • 25 REAL MP3s AT QUESTIONABLE BITRATE •
              ADS ENDURED: {adsEndured} • USABILITY IS FOR THE WEAK ⚠ &nbsp;&nbsp;&nbsp;
              ⚠ SPOTIFAIL™ CARNIVAL EDITION • 25 REAL MP3s AT QUESTIONABLE BITRATE •
              ADS ENDURED: {adsEndured} • USABILITY IS FOR THE WEAK ⚠
            </span>
          </div>
        </div>
      </header>

      {/* Request Good Song Rejection Popup */}
      {requestPopupOpen && (
        <div className="mp-popup" role="alertdialog" aria-label="Song request rejected">
          <div className="mp-popup-titlebar">
            <span>🚫 REQUEST DENIED 🚫</span>
            <button
              type="button"
              className="mp-popup-x"
              onClick={() => setRequestPopupOpen(false)}
            >
              ×
            </button>
          </div>
          <div className="mp-popup-body">
            <p>
              Only the {PLAYER_SONGS.length} certified bangers in this torture chamber
              and endless mattress ads are licensed until 2099.
            </p>
            <button
              type="button"
              className="mp-popup-ok"
              onClick={() => setRequestPopupOpen(false)}
            >
              I Accept Bad Music
            </button>
          </div>
        </div>
      )}

      {/* Dashboard Body: Yellow Sidebar + Chaotic Main Content */}
      <div className="mp-dashboard-layout">
        {/* Yellow Sidebar with Badly Aligned Navigation Options */}
        <aside className="mp-yellow-sidebar" aria-label="Badly aligned navigation">
          <div className="mp-sidebar-title">MENU.EXE</div>
          <ul className="mp-sidebar-list">
            {SIDEBAR_NAV_ITEMS.map((item) => (
              <li key={item.id} className={`mp-snav-item ${item.cls}`}>
                <button
                  type="button"
                  className="mp-snav-btn"
                  onClick={() => handleSidebarNav(item)}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>

          {/* Awkward Sidebar Fake Ad */}
          <div
            className={`mp-ad ${FAKE_ADS[1].cls}`}
            role="button"
            tabIndex={0}
            onClick={() => handleAdClick(FAKE_ADS[1])}
            onKeyDown={(e) => e.key === 'Enter' && handleAdClick(FAKE_ADS[1])}
          >
            <span className="mp-ad-badge">{FAKE_ADS[1].badge}</span>
            <strong>{FAKE_ADS[1].headline}</strong>
            <p>{FAKE_ADS[1].body}</p>
          </div>

          <div className="mp-sidebar-skeleton-box" aria-hidden="true">
            <img src={dancingSkeletonImg} alt="" className="mp-sidebar-skeleton" />
            <span>BONES VIBING TO 12 KBPS</span>
          </div>
        </aside>

        {/* Main Torture Chamber Area */}
        <main className="mp-main-content">
          {/* Distorted Checkerboard Zone + Neon Pink Welcome Banner */}
          <section className="mp-banner-distorted-zone">
            <div className="mp-distorted-checker mp-distorted-checker--banner" aria-hidden="true" />
            <div className="mp-welcome-banner">
              <span className="mp-banner-stamp">CARNIVAL AUDIO HAZARD v98.2</span>
              <h1>WELCOME TO THE MUSIC TORTURE CHAMBER</h1>
              <p className="mp-welcome-sub">
                Logged in as <strong>{user?.username || 'Anonymous Victim'}</strong> —
                no refunds, no symmetry, no mercy.
              </p>
            </div>
          </section>

          {/* Oversized, Awkwardly Positioned Search Bar + Fake Ad */}
          <section className="mp-search-chaos-zone" aria-label="Chaotic song search">
            <form className="mp-search-form" onSubmit={handleDontSearchSubmit}>
              <input
                type="search"
                value={searchInput}
                onChange={handleSearchChange}
                placeholder="TYPE A SONG OR ARTIST (WE WARNED YOU)..."
                aria-label="Search songs or artists"
                className="mp-oversized-search-input"
              />
              <button type="submit" className="mp-dont-search-btn">
                DON’T SEARCH
              </button>
              {searchQuery && (
                <button
                  type="button"
                  className="mp-clear-search-btn"
                  onClick={handleClearSearch}
                >
                  ABORT SEARCH
                </button>
              )}
            </form>

            {/* Awkward Search Fake Ad */}
            <div
              className={`mp-ad ${FAKE_ADS[0].cls}`}
              role="button"
              tabIndex={0}
              onClick={() => handleAdClick(FAKE_ADS[0])}
              onKeyDown={(e) => e.key === 'Enter' && handleAdClick(FAKE_ADS[0])}
            >
              <span className="mp-ad-badge">{FAKE_ADS[0].badge}</span>
              <strong>{FAKE_ADS[0].headline}</strong>
              <p>{FAKE_ADS[0].body}</p>
            </div>
          </section>

          {/* Live Status / Search Count Readout */}
          <div className="mp-status-ticker" role="status" aria-live="polite">
            <span>📢 {statusMessage}</span>
            <span className="mp-match-pill">
              TRACKS VISIBLE: {matchingSongs.length} / {PLAYER_SONGS.length}
            </span>
          </div>

          {/* SECTION 1: Recommended Against Your Taste */}
          <section
            id="section-recommended"
            className="mp-section mp-section--recommended"
            aria-labelledby="heading-recommended"
          >
            <div className="mp-section-header mp-section-header--1">
              <h2 id="heading-recommended">Recommended Against Your Taste</h2>
              <span>Algorithmic Sabotage ({recommendedSongs.length})</span>
            </div>
            {recommendedSongs.length > 0 ? (
              <div className="mp-songs-chaos-grid">
                {recommendedSongs.map((song, idx) =>
                  renderSongCard(song, idx, 'rec')
                )}
              </div>
            ) : (
              <p className="mp-empty-msg">
                No tracks matched "{searchQuery}" in Recommended Against Your Taste.
              </p>
            )}
          </section>

          {/* Awkward Mid-Page Fake Ad + Distorted Checkerboard Strip */}
          <div className="mp-awkward-ad-strip">
            <div className="mp-distorted-checker mp-distorted-checker--strip" aria-hidden="true" />
            <div
              className={`mp-ad ${FAKE_ADS[2].cls}`}
              role="button"
              tabIndex={0}
              onClick={() => handleAdClick(FAKE_ADS[2])}
              onKeyDown={(e) => e.key === 'Enter' && handleAdClick(FAKE_ADS[2])}
            >
              <span className="mp-ad-badge">{FAKE_ADS[2].badge}</span>
              <strong>{FAKE_ADS[2].headline}</strong>
              <p>{FAKE_ADS[2].body}</p>
            </div>
          </div>

          {/* SECTION 2: Songs Nobody Asked For */}
          <section
            id="section-nobody"
            className="mp-section mp-section--nobody"
            aria-labelledby="heading-nobody"
          >
            <div className="mp-distorted-checker mp-distorted-checker--nobody" aria-hidden="true" />
            <div className="mp-section-header mp-section-header--2">
              <h2 id="heading-nobody">Songs Nobody Asked For</h2>
              <span>Mandatory Earworms ({nobodySongs.length})</span>
            </div>
            {nobodySongs.length > 0 ? (
              <div className="mp-songs-chaos-grid mp-songs-chaos-grid--alt">
                {nobodySongs.map((song, idx) => renderSongCard(song, idx + 3, 'nob'))}
              </div>
            ) : (
              <p className="mp-empty-msg">
                No tracks matched "{searchQuery}" in Songs Nobody Asked For.
              </p>
            )}
          </section>

          {/* SECTION 3: Recently Suffered + Awkward Fake Ad */}
          <section
            id="section-recent"
            className="mp-section mp-section--recent"
            aria-labelledby="heading-recent"
          >
            <div className="mp-section-header mp-section-header--3">
              <h2 id="heading-recent">Recently Suffered</h2>
              <span>Your Questionable History ({recentlySufferedSongs.length})</span>
            </div>

            <div className="mp-recent-with-ad">
              <div className="mp-songs-chaos-grid mp-songs-chaos-grid--compact">
                {recentlySufferedSongs.length > 0 ? (
                  recentlySufferedSongs.map((song, idx) =>
                    renderSongCard(song, idx + 1, 'rec-hist')
                  )
                ) : (
                  <p className="mp-empty-msg">
                    No matching songs in Recently Suffered.
                  </p>
                )}
              </div>

              <div
                className={`mp-ad ${FAKE_ADS[3].cls}`}
                role="button"
                tabIndex={0}
                onClick={() => handleAdClick(FAKE_ADS[3])}
                onKeyDown={(e) => e.key === 'Enter' && handleAdClick(FAKE_ADS[3])}
              >
                <span className="mp-ad-badge">{FAKE_ADS[3].badge}</span>
                <strong>{FAKE_ADS[3].headline}</strong>
                <p>{FAKE_ADS[3].body}</p>
              </div>
            </div>
          </section>

          {/* SECTION 4: My Painlist */}
          <section
            id="section-painlist"
            className="mp-section mp-section--painlist"
            aria-labelledby="heading-painlist"
          >
            <div className="mp-section-header mp-section-header--4">
              <h2 id="heading-painlist">My Painlist</h2>
              <span>Self-Inflicted Favorites ({painlistSongs.length})</span>
            </div>
            {painlistSongs.length > 0 ? (
              <div className="mp-songs-chaos-grid">
                {painlistSongs.map((song, idx) =>
                  renderSongCard(song, idx + 5, 'pain')
                )}
              </div>
            ) : (
              <p className="mp-empty-msg">
                {searchQuery
                  ? `No Painlist tracks matched "${searchQuery}".`
                  : 'My Painlist is empty! Click "+ PAINLIST" on any song card to suffer later.'}
              </p>
            )}
          </section>
        </main>
      </div>

      {/* Screaming Cat Wearing Headphones in Corner with Sarcastic Speech Bubbles */}
      <aside
        className={`mp-cat-corner ${isKnobEscaped ? 'mp-cat-corner--celebrating' : ''}`}
        aria-label="Screaming DJ Cat commentary"
      >
        <div className="mp-cat-bubble-main" aria-live="polite">
          {catMainSpeech}
        </div>
        <div className="mp-cat-bubble-mini">
          {isKnobEscaped
            ? '🎉 KNOB ESCAPED! VICTORY! 🎉'
            : 'CLICK ME FOR MORE JUDGEMENT'}
        </div>
        <button
          type="button"
          className="mp-cat-corner-btn"
          onClick={() => setCatQuipIdx((prev) => prev + 1)}
          title="Click DJ Screaming Cat for sarcastic commentary"
        >
          <img
            src={screamingCatImg}
            alt="Screaming cat wearing neon headphones"
            className="mp-cat-corner-img"
          />
          <span className="mp-cat-corner-tag">
            {isKnobEscaped ? '🥳 PARTY CAT 🥳' : 'DJ SCREAMING CAT'}
          </span>
        </button>
      </aside>

      {/* Fixed Purple Music Player at Bottom with Neon Green Borders & Reversed Playback Controls */}
      <footer className="mp-bottom-player" aria-label="Fixed music player">
        <div className="mp-bp-track">
          <div
            className={`mp-bp-cover-spin ${
              isPlaying ? (isReversed ? 'mp-bp-spin-rev' : 'mp-bp-spin') : ''
            }`}
          >
            {currentSong?.coverSrc && (
              <img
                src={currentSong.coverSrc}
                alt={`${currentSong.title} cover`}
                className="mp-bp-cover"
              />
            )}
          </div>
          <div className="mp-bp-meta">
            <span className="mp-bp-status-pill">
              {isPlaying ? '▶ PLAYING NOW' : '⏸ PAUSED'}
            </span>
            <strong className="mp-bp-title">{displayTitle}</strong>
            <span className="mp-bp-artist">{currentSong?.artist}</span>
          </div>
        </div>

        {/* Reversed Playback Controls: NEXT on Left, PLAY in Center, PREV on Right */}
        <div className="mp-bp-center">
          <div className="mp-bp-controls" aria-label="Reversed playback controls">
            <button
              type="button"
              className="mp-bp-btn mp-bp-btn--next"
              onClick={() => handleStepTrack(1)}
              title="Next track (placed on the left on purpose)"
            >
              ⏭ NEXT (LEFT?!)
            </button>
            <button
              type="button"
              className="mp-bp-btn mp-bp-btn--play"
              onClick={handleTogglePlay}
            >
              {isPlaying ? '⏸ PAUSE' : '▶ PLAY'}
            </button>
            <button
              type="button"
              className="mp-bp-btn mp-bp-btn--prev"
              onClick={() => handleStepTrack(-1)}
              title="Previous track (placed on the right on purpose)"
            >
              PREV (RIGHT?!) ⏮
            </button>
            <button
              type="button"
              className={`mp-bp-btn mp-bp-btn--rev ${isReversed ? 'mp-bp-btn--rev-on' : ''}`}
              onClick={() => {
                setIsReversed((prev) => !prev)
                setStatusMessage(
                  !isReversed
                    ? 'Reverse mode ON: titles and turntable are backwards!'
                    : 'Reverse mode OFF.'
                )
              }}
            >
              🔁 {isReversed ? 'UN-REVERSE' : 'REVERSE'}
            </button>
          </div>

          <div className="mp-bp-seek-row">
            <span>{formatSeconds(elapsed)}</span>
            <input
              type="range"
              min="0"
              max={currentDuration}
              value={Math.min(elapsed, currentDuration)}
              onChange={handleSeek}
              aria-label="Song progress slider"
              className="mp-bp-seek"
            />
            <span>{formatSeconds(currentDuration)}</span>
          </div>
        </div>

        {/* THE INFINITE VOLUME OF MISERY */}
        <InfiniteVolumeOfMisery
          volume={volume}
          isMuted={isMuted}
          onVolumeChange={setVolume}
          onToggleMute={() => {
            const nextMuted = !isMuted
            setIsMuted(nextMuted)
            setStatusMessage(
              nextMuted
                ? 'EMERGENCY MUTE ACTIVATED! Silence achieved.'
                : 'Emergency Mute disengaged. Brace your ears.'
            )
          }}
          onEscapeStateChange={handleEscapeStateChange}
          onStatusNotice={handleVolumeStatusNotice}
        />
      </footer>
    </div>
  )
}

export default MusicPlayer
