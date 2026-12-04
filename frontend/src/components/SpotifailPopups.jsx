import { useState } from 'react'

export function SpotifailPopups({
  showVisitConfirm,
  onCloseVisitConfirm,
  showAgeGate,
  onCloseAgeGate,
  showMusicPref,
  onCloseMusicPref,
  showCookiePopup,
  onCloseCookiePopup,
  showContinueBlocked,
  onCloseContinueBlocked,
}) {
  const [visitStage, setVisitStage] = useState(1)
  const [visitNote, setVisitNote] = useState('')
  const [ageSeconds, setAgeSeconds] = useState('')
  const [ageFeedback, setAgeFeedback] = useState('')
  const [prefFeedback, setPrefFeedback] = useState('')
  const [cookieNote, setCookieNote] = useState('')

  const handleVisitYes = () => {
    if (visitStage === 1) {
      setVisitStage(2)
      setVisitNote('')
      return
    }
    onCloseVisitConfirm()
  }

  const handleVisitNo = () => {
    setVisitNote('Too bad. You are already trapped here anyway.')
  }

  const handleAgeSubmit = (e) => {
    e.preventDefault()
    const num = Number(ageSeconds)
    if (!ageSeconds.trim() || Number.isNaN(num) || num <= 0) {
      setAgeFeedback('Invalid seconds! Are you unborn?')
      return
    }
    const years = num / 31557600
    if (years < 1) {
      setAgeFeedback(`Only ${years.toFixed(4)} years old?! Too young for bad UI.`)
      return
    }
    setAgeFeedback(
      `Congrats, ${years.toFixed(1)} years wasted on Earth. Approved!`
    )
    setTimeout(() => onCloseAgeGate(), 700)
  }

  const handlePrefPick = (choice) => {
    const roasts = {
      Classical: 'Classical? Enjoy 400 ads interrupting Beethoven.',
      Rock: 'Rock? Everything here sounds like a dial-up modem anyway.',
      Pop: 'Pop? Bold of you to assume we have songs you like.',
      'None of your business': 'Rude. We already sold your preferences anyway.',
    }
    setPrefFeedback(roasts[choice] || 'Noted and ignored.')
    setTimeout(() => onCloseMusicPref(), 800)
  }

  const handleCookieAccept = (extra) => {
    setCookieNote(
      extra
        ? 'Extra 4,096 tracking cookies baked directly into your browser!'
        : 'Accepted! Now deploying mandatory cookie overflow.'
    )
    setTimeout(() => onCloseCookiePopup(), 700)
  }

  return (
    <>
      {showVisitConfirm && (
        <div
          className="sf-popup sf-popup--visit"
          role="dialog"
          aria-label="Visit confirmation"
        >
          <button
            type="button"
            className="sf-popup-close sf-popup-close--bottom-left"
            onClick={onCloseVisitConfirm}
            title="Close from unexpected corner"
          >
            ×
          </button>
          <h3>⚠ IMPORTANT QUESTION ⚠</h3>
          <p>
            {visitStage === 1
              ? 'Are you sure you want to visit this website?'
              : 'Are you really really sure?'}
          </p>
          {visitNote && <p className="sf-popup-sub">{visitNote}</p>}
          <div className="sf-popup-actions">
            <button
              type="button"
              className="sf-btn sf-btn--lime"
              onClick={handleVisitYes}
            >
              Yes
            </button>
            <button
              type="button"
              className="sf-btn sf-btn--red"
              onClick={handleVisitNo}
            >
              No
            </button>
          </div>
        </div>
      )}

      {showAgeGate && (
        <div
          className="sf-popup sf-popup--age"
          role="dialog"
          aria-label="Age verification"
        >
          <button
            type="button"
            className="sf-popup-close sf-popup-close--bottom-right"
            onClick={onCloseAgeGate}
            title="Sneaky bottom-right close"
          >
            ×
          </button>
          <h3>AGE VERIFICATION</h3>
          <p>Enter your age in seconds.</p>
          <form onSubmit={handleAgeSubmit} className="sf-age-form">
            <input
              type="number"
              className="sf-input"
              value={ageSeconds}
              onChange={(e) => setAgeSeconds(e.target.value)}
              placeholder="e.g. 694200000"
            />
            <button type="submit" className="sf-btn sf-btn--blue">
              Calculate Suffering
            </button>
          </form>
          {ageFeedback && <p className="sf-popup-sub">{ageFeedback}</p>}
        </div>
      )}

      {showMusicPref && (
        <div
          className="sf-popup sf-popup--pref"
          role="dialog"
          aria-label="Music preference"
        >
          <button
            type="button"
            className="sf-popup-close sf-popup-close--top-left"
            onClick={onCloseMusicPref}
            title="Top-left close"
          >
            ×
          </button>
          <h3>PICK YOUR MUSIC TASTE</h3>
          <p>We will ignore your choice immediately:</p>
          <div className="sf-pref-grid">
            {['Classical', 'Rock', 'Pop', 'None of your business'].map((opt) => (
              <button
                key={opt}
                type="button"
                className="sf-btn sf-btn--pink"
                onClick={() => handlePrefPick(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
          {prefFeedback && <p className="sf-popup-sub">{prefFeedback}</p>}
        </div>
      )}

      {showCookiePopup && (
        <div
          className="sf-popup sf-popup--cookie"
          role="dialog"
          aria-label="Cookie consent"
        >
          <button
            type="button"
            className="sf-popup-close sf-popup-close--bottom-center"
            onClick={onCloseCookiePopup}
            title="Hidden bottom-center close"
          >
            ×
          </button>
          <h3>🍪 COOKIE DEMANDS 🍪</h3>
          <p>We respect your privacy zero percent. Pick an option:</p>
          {cookieNote && <p className="sf-popup-sub">{cookieNote}</p>}
          <div className="sf-popup-actions">
            <button
              type="button"
              className="sf-btn sf-btn--lime"
              onClick={() => handleCookieAccept(false)}
            >
              Accept Cookies
            </button>
            <button
              type="button"
              className="sf-btn sf-btn--pink"
              onClick={() => handleCookieAccept(true)}
            >
              Accept More Cookies
            </button>
          </div>
        </div>
      )}

      {showContinueBlocked && (
        <div
          className="sf-popup sf-popup--blocked"
          role="alertdialog"
          aria-label="Continue without logging in error"
        >
          <button
            type="button"
            className="sf-popup-close sf-popup-close--bottom-left"
            onClick={onCloseContinueBlocked}
          >
            ×
          </button>
          <h3>ACCESS DENIED!</h3>
          <p>Please log in to continue without logging in.</p>
          <button
            type="button"
            className="sf-btn sf-btn--red"
            onClick={onCloseContinueBlocked}
          >
            Make Sense (No)
          </button>
        </div>
      )}
    </>
  )
}

export default SpotifailPopups
