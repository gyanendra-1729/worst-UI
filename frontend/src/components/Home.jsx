import { useCallback, useEffect, useRef, useState } from 'react'
import screamingCatImg from '../assets/screaming-cat.jpg'
import { SONGS } from '../utils/songsCatalog'
import SpotifailLoader from './SpotifailLoader'
import SpotifailPopups from './SpotifailPopups'
import './Home.css'

const LOGO_TEXT = 'SpOtIfAiL™'
const HERO_TEXT = 'WELCOME TO SPOTIFAIL'
const RAINBOW_COLORS = [
  '#FF0000',
  '#FF00FF',
  '#0000FF',
  '#00AA00',
  '#FF6600',
  '#9900FF',
  '#0088FF',
]

const NAV_ITEMS = [
  { id: 'home', label: 'Home', msg: 'You are ALREADY on Home. Stop clicking.' },
  {
    id: 'about',
    label: 'About Nothing',
    msg: 'About Nothing: Founded in 2099 to waste bandwidth and hurt eyes.',
  },
  {
    id: 'premium',
    label: 'Premium?',
    msg: 'Premium costs MORE money for FEWER songs and EXTRA ads!',
  },
  {
    id: 'help',
    label: 'Help(?)',
    msg: 'Help is unavailable. Nobody here knows how this site works either.',
  },
]

const FAKE_REVIEWS = [
  {
    quote: 'Worst experience of my life — 1/5 stars.',
    author: '— Anonymous Victim #402',
    font: 'comic',
  },
  {
    quote: 'I tried to lower the volume and my speakers filed a restraining order.',
    author: '— DJ Regret',
    font: 'times',
  },
  {
    quote: 'Unknown Song.mp3.exe deleted my homework and played a 4-minute toothpaste ad.',
    author: '— Loyal Hater since 1999',
    font: 'impact',
  },
]

const ALBUM_COVERS = [
  { title: 'Dial-Up Symphony', sub: '56kbps Greatest Screeches', cls: 'sf-album--1' },
  { title: 'Oops! All Ads', sub: 'Feat. 10hr Insurance Jingle', cls: 'sf-album--2' },
  { title: '404 Hits Not Found', sub: 'Silence + Static', cls: 'sf-album--3' },
]

let hasFinishedInitialLoad = false

export function Home({ onLoginClick, onSignupClick }) {
  const [isLoading, setIsLoading] = useState(() => !hasFinishedInitialLoad)
  const [notice, setNotice] = useState(
    'TIP: Everything on this page is working against you.'
  )

  // Auth button chaos state
  const [buttonsSwapped, setButtonsSwapped] = useState(false)
  const [failedAuthAttempts, setFailedAuthAttempts] = useState(0)
  const [showLogOutPrank, setShowLogOutPrank] = useState(false)

  // Popups state
  const [showVisitConfirm, setShowVisitConfirm] = useState(true)
  const [showAgeGate, setShowAgeGate] = useState(true)
  const [showMusicPref, setShowMusicPref] = useState(true)
  const [showCookiePopup, setShowCookiePopup] = useState(true)
  const [showContinueBlocked, setShowContinueBlocked] = useState(false)

  // Additional chaotic widgets
  const [visitorCount, setVisitorCount] = useState(-4812)
  const [rawSlider, setRawSlider] = useState(80) // Reverse: 80 on slider => 20% volume
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playerStatus, setPlayerStatus] = useState(() =>
    SONGS.length > 0
      ? `Ready (${SONGS.length} downloaded MP3 tracks loaded)`
      : 'No downloaded MP3 tracks found'
  )
  const audioRef = useRef(null)

  const currentSong = SONGS[currentTrackIndex] ?? null
  const effectiveVolume = 100 - rawSlider

  // Occasionally toggle Login label to "LOG OUT"
  useEffect(() => {
    const timer = setInterval(() => {
      setShowLogOutPrank((prev) => !prev)
    }, 2200)
    return () => clearInterval(timer)
  }, [])

  // Negative visitor counter keeps dropping
  useEffect(() => {
    if (isLoading) return undefined
    const timer = setInterval(() => {
      setVisitorCount((prev) => prev - Math.floor(1 + Math.random() * 7))
    }, 2500)
    return () => clearInterval(timer)
  }, [isLoading])

  // Sync reverse volume slider to actual HTML5 audio element
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = effectiveVolume / 100
  }, [effectiveVolume])

  // Sync play/pause and track switches to HTML5 audio element
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !currentSong) return

    if (isPlaying) {
      audio.play().catch((err) => {
        if (err?.name === 'AbortError') return
        setIsPlaying(false)
        setPlayerStatus('Playback blocked by browser — click Play or a song again.')
      })
    } else {
      audio.pause()
    }
  }, [currentSong, isPlaying])

  const handleLoadingDone = useCallback(() => {
    hasFinishedInitialLoad = true
    setIsLoading(false)
  }, [])

  const registerEscapeAttempt = () => {
    setButtonsSwapped((prev) => !prev)
    setFailedAuthAttempts((prev) => {
      const next = prev + 1
      if (next < 3) {
        setNotice(
          `NOPE! Buttons swapped! Failed attempt ${next}/3 before we let you click.`
        )
      } else {
        setNotice(
          '3 failed attempts reached! Fine, click Login or Sign Up now.'
        )
      }
      return next
    })
  }

  const handleAuthPointerEnter = (event) => {
    if (event.pointerType !== 'mouse') return
    if (failedAuthAttempts >= 3) return
    registerEscapeAttempt()
  }

  const handleLoginClick = () => {
    if (failedAuthAttempts < 3) {
      registerEscapeAttempt()
      return
    }
    if (onLoginClick) {
      onLoginClick()
      return
    }
    setNotice('Login clicked! (Connect onLoginClick to open Login page)')
  }

  const handleSignupClick = () => {
    if (failedAuthAttempts < 3) {
      registerEscapeAttempt()
      return
    }
    if (onSignupClick) {
      onSignupClick()
      return
    }
    setNotice('Sign Up clicked! (Connect onSignupClick to open Signup page)')
  }

  const handleTogglePlayer = () => {
    if (!currentSong) {
      setPlayerStatus('No downloaded MP3 tracks found in frontend/src/Songs.')
      return
    }
    setIsPlaying((prev) => {
      const next = !prev
      setPlayerStatus(
        next ? `Playing: ${currentSong.title}` : `Paused: ${currentSong.title}`
      )
      return next
    })
  }

  const handleSelectTrack = (index) => {
    const selected = SONGS[index]
    if (!selected) return
    setCurrentTrackIndex(index)
    setIsPlaying(true)
    setPlayerStatus(`Playing: ${selected.title}`)
  }

  const handlePrevTrack = () => {
    if (SONGS.length === 0) return
    const prevIndex = (currentTrackIndex - 1 + SONGS.length) % SONGS.length
    handleSelectTrack(prevIndex)
  }

  const handleNextTrack = () => {
    if (SONGS.length === 0) return
    const nextIndex = (currentTrackIndex + 1) % SONGS.length
    handleSelectTrack(nextIndex)
  }

  const renderLoginButton = () => (
    <button
      key="auth-login"
      type="button"
      className="sf-auth-btn sf-auth-btn--login"
      onPointerEnter={handleAuthPointerEnter}
      onClick={handleLoginClick}
    >
      {showLogOutPrank ? 'LOG OUT' : 'Login'}
    </button>
  )

  const renderSignupButton = () => (
    <button
      key="auth-signup"
      type="button"
      className="sf-auth-btn sf-auth-btn--signup"
      onPointerEnter={handleAuthPointerEnter}
      onClick={handleSignupClick}
    >
      Sign Up
    </button>
  )

  return (
    <div className="spotifail-shell">
      {isLoading && <SpotifailLoader onComplete={handleLoadingDone} />}

      {/* Floating musical notes & rotating vinyl records */}
      <div className="sf-decor-layer" aria-hidden="true">
        <span className="sf-note sf-note--1">♪</span>
        <span className="sf-note sf-note--2">♫</span>
        <span className="sf-note sf-note--3">♬</span>
        <span className="sf-note sf-note--4">♩</span>
        <span className="sf-note sf-note--5">♯</span>

        <div className="sf-vinyl sf-vinyl--left">
          <div className="sf-vinyl-label">FAIL</div>
        </div>
        <div className="sf-vinyl sf-vinyl--right">
          <div className="sf-vinyl-label">ADS</div>
        </div>
      </div>

      {/* Header */}
      <header className="sf-header">
        <div className="sf-header-top">
          <div className="sf-logo-spin" aria-label="Spotifail rotating logo">
            {LOGO_TEXT.split('').map((ch, idx) => (
              <span
                key={`logo-${idx}`}
                style={{
                  color: RAINBOW_COLORS[idx % RAINBOW_COLORS.length],
                }}
              >
                {ch}
              </span>
            ))}
          </div>

          <nav className="sf-nav" aria-label="Chaotic main navigation">
            {NAV_ITEMS.map((item, idx) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`sf-nav-link sf-nav-link--${idx}`}
                onClick={(e) => {
                  e.preventDefault()
                  setNotice(item.msg)
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="sf-visitor-box">
            <span>VISITORS TODAY:</span>
            <strong>{visitorCount.toLocaleString()}</strong>
          </div>
        </div>

        <div className="sf-marquee-bar" role="region" aria-label="Music warning">
          <div className="sf-marquee-track">
            <span>
              ⚠ WARNING: THIS WEBSITE CONTAINS MUSIC ⚠ &nbsp;&nbsp;&nbsp; ⚠
              WARNING: THIS WEBSITE CONTAINS MUSIC ⚠ &nbsp;&nbsp;&nbsp; ⚠
              WARNING: THIS WEBSITE CONTAINS MUSIC ⚠ &nbsp;&nbsp;&nbsp;
            </span>
          </div>
        </div>
      </header>

      <main className="sf-main">
        {/* Hero section */}
        <section className="sf-hero" aria-labelledby="spotifail-hero-heading">
          <h1 id="spotifail-hero-heading" className="sf-hero-title">
            {HERO_TEXT.split('').map((ch, idx) => (
              <span
                key={`hero-${idx}`}
                style={{
                  color:
                    ch === ' '
                      ? 'transparent'
                      : RAINBOW_COLORS[idx % RAINBOW_COLORS.length],
                }}
              >
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
          </h1>

          <p className="sf-tagline-1">Music at your inconvenience.</p>
          <p className="sf-tagline-2">
            Millions of songs. Almost none that you like.
          </p>

          <div className="sf-hero-stage">
            <figure className="sf-cat-frame">
              <img
                src={screamingCatImg}
                alt="Screaming confused cat wearing oversized neon headphones"
                className="sf-cat-img"
              />
              <figcaption>
                Actual photo of our average listener after 4 seconds.
              </figcaption>
            </figure>

            <aside className="sf-tilted-ad" aria-label="Zero percent free ad">
              <div className="sf-ad-sticker">HOT DEAL!!</div>
              <h2>0% FREE!</h2>
              <p>Listen to advertisements with occasional music breaks.</p>
              <button
                type="button"
                className="sf-btn sf-btn--blue"
                onClick={() =>
                  setNotice('Ad clicked! Adding 12 extra unskippable ads.')
                }
              >
                Pay Now For Nothing
              </button>
            </aside>
          </div>

          {/* Login, Sign Up & Continue without logging in */}
          <div className="sf-auth-zone">
            <p className="sf-auth-counter">
              Door Guard Status:{' '}
              {failedAuthAttempts < 3
                ? `Catch the buttons! (${failedAuthAttempts}/3 failed attempts)`
                : 'UNLOCKED! You survived 3 failures — click to enter!'}
            </p>

            <div className="sf-auth-row">
              {buttonsSwapped ? (
                <>
                  {renderSignupButton()}
                  {renderLoginButton()}
                </>
              ) : (
                <>
                  {renderLoginButton()}
                  {renderSignupButton()}
                </>
              )}

              <button
                type="button"
                className="sf-auth-btn sf-auth-btn--guest"
                onClick={() => setShowContinueBlocked(true)}
              >
                Continue without logging in
              </button>
            </div>

            <p className="sf-notice-bar" role="status" aria-live="polite">
              {notice}
            </p>
          </div>
        </section>

        {/* Moving album covers */}
        <section className="sf-albums-zone" aria-label="Drifting album covers">
          <h2 className="sf-section-title">
            UNSTABLE ALBUM COVERS (TRY CATCHING ONE)
          </h2>
          <div className="sf-albums-stage">
            {ALBUM_COVERS.map((album) => (
              <article
                key={album.title}
                className={`sf-album ${album.cls}`}
                onClick={() =>
                  setNotice(`"${album.title}" is corrupted. Try screaming louder.`)
                }
              >
                <div className="sf-album-disc">💿</div>
                <h3>{album.title}</h3>
                <p>{album.sub}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Chaotic widgets: mini player, reverse volume slider, worse premium ad */}
        <section className="sf-chaos-grid" aria-label="Unhelpful audio tools">
          <div className="sf-widget sf-widget--player">
            <h3>MINIATURE MUSIC PLAYER™ ({SONGS.length} MP3s)</h3>
            <div className="sf-track-name">
              Now Playing:{' '}
              <code>{currentSong ? currentSong.title : 'No MP3 tracks found'}</code>
            </div>
            <audio
              ref={audioRef}
              src={currentSong?.url}
              preload="metadata"
              onEnded={handleNextTrack}
            />
            <div className="sf-player-controls">
              <button
                type="button"
                className="sf-btn sf-btn--blue"
                onClick={handlePrevTrack}
                disabled={SONGS.length === 0}
              >
                ⏮ Prev
              </button>
              <button
                type="button"
                className="sf-btn sf-btn--lime"
                onClick={handleTogglePlayer}
                disabled={SONGS.length === 0}
              >
                {isPlaying ? '⏸ Pause' : '▶ Play'}
              </button>
              <button
                type="button"
                className="sf-btn sf-btn--pink"
                onClick={handleNextTrack}
                disabled={SONGS.length === 0}
              >
                ⏭ Skip
              </button>
            </div>
            <p className="sf-player-status">{playerStatus}</p>

            {SONGS.length > 0 && (
              <ul className="sf-song-list" aria-label="Downloaded songs playlist">
                {SONGS.map((song, index) => {
                  const isActive = index === currentTrackIndex
                  return (
                    <li key={song.id}>
                      <button
                        type="button"
                        className={`sf-song-item ${isActive ? 'sf-song-item--active' : ''}`}
                        onClick={() => handleSelectTrack(index)}
                        title={song.title}
                      >
                        <span className="sf-song-index">{index + 1}.</span>
                        <span className="sf-song-title">{song.title}</span>
                        {isActive && isPlaying && (
                          <span className="sf-song-playing">▶</span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="sf-widget sf-widget--volume">
            <h3>REVERSE VOLUME CONTROL</h3>
            <p className="sf-volume-hint">
              Slide RIGHT for quieter. Slide LEFT for ear damage.
            </p>
            <input
              type="range"
              min="0"
              max="100"
              value={rawSlider}
              onChange={(e) => setRawSlider(Number(e.target.value))}
              aria-label="Reverse volume slider"
              className="sf-volume-slider"
            />
            <div className="sf-volume-readout">
              <span>Slider Position: {rawSlider}%</span>
              <strong>Actual Volume: {effectiveVolume}%</strong>
            </div>
          </div>

          <div className="sf-widget sf-widget--premium">
            <span className="sf-ad-sticker">WORSE VALUE!</span>
            <h3>SPOTIFAIL PREMIUM ULTRA-BAD™</h3>
            <ul>
              <li>✖ 65% FEWER songs than free tier</li>
              <li>✖ 400% MORE unskippable mattress ads</li>
              <li>✖ Higher price: $199.99 / week</li>
            </ul>
            <button
              type="button"
              className="sf-btn sf-btn--red"
              onClick={() =>
                setNotice(
                  'Card declined preemptively. Thank you for trying Premium!'
                )
              }
            >
              Upgrade &amp; Downgrade Today
            </button>
          </div>
        </section>

        {/* Fake 1/5 star user reviews */}
        <section className="sf-reviews-zone" aria-label="Terrible user reviews">
          <h2 className="sf-section-title">WHAT OUR SUFFERERS SAY</h2>
          <div className="sf-reviews-grid">
            {FAKE_REVIEWS.map((rev, idx) => (
              <blockquote
                key={rev.author}
                className={`sf-review sf-review--${idx} sf-font-${rev.font}`}
              >
                <div className="sf-stars">★☆☆☆☆ (1/5)</div>
                <p>&ldquo;{rev.quote}&rdquo;</p>
                <footer>{rev.author}</footer>
              </blockquote>
            ))}
          </div>

          <div className="sf-resummon-wrap">
            <button
              type="button"
              className="sf-btn sf-btn--pink"
              onClick={() => {
                setShowVisitConfirm(true)
                setShowAgeGate(true)
                setShowMusicPref(true)
                setShowCookiePopup(true)
              }}
            >
              Summon All Annoying Popups Again!
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="sf-footer">
        <p className="sf-footer-best">Best viewed with eyes closed.</p>
        <p className="sf-footer-copy">
          Copyright © 2099 Spotifail™ Corp. All wrongs reserved.
        </p>
      </footer>

      {/* Ridiculous Popups */}
      {!isLoading && (
        <SpotifailPopups
          showVisitConfirm={showVisitConfirm}
          onCloseVisitConfirm={() => setShowVisitConfirm(false)}
          showAgeGate={showAgeGate}
          onCloseAgeGate={() => setShowAgeGate(false)}
          showMusicPref={showMusicPref}
          onCloseMusicPref={() => setShowMusicPref(false)}
          showCookiePopup={showCookiePopup}
          onCloseCookiePopup={() => setShowCookiePopup(false)}
          showContinueBlocked={showContinueBlocked}
          onCloseContinueBlocked={() => setShowContinueBlocked(false)}
        />
      )}
    </div>
  )
}

export default Home
