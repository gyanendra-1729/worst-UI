import { useEffect, useState } from 'react'

const LOADING_MESSAGES = [
  'Downloading the Internet…',
  'Asking the singer for permission…',
  'Finding your terrible music taste…',
  'Preparing advertisements…',
]

export function SpotifailLoader({ onComplete }) {
  const [progress, setProgress] = useState(0)
  const [dropCount, setDropCount] = useState(0)
  const [messageIndex, setMessageIndex] = useState(0)
  const [hasRestartedOnce, setHasRestartedOnce] = useState(false)
  const [skipNote, setSkipNote] = useState('')

  useEffect(() => {
    const msgTimer = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length)
    }, 950)
    return () => clearInterval(msgTimer)
  }, [])

  useEffect(() => {
    const tick = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 99 && dropCount < 2) {
          setDropCount((d) => d + 1)
          setSkipNote(
            dropCount === 0
              ? '99% reached! Oops, dropped back to 10% for dramatic effect.'
              : '99% again! Dropping to 10% one more time because we can.'
          )
          return 10
        }

        if (prev >= 100 && dropCount >= 2) {
          clearInterval(tick)
          onComplete()
          return 100
        }

        const step = dropCount >= 2 && prev >= 92 ? 4 : 7 + (prev % 5)
        const next = prev + step
        if (dropCount < 2 && next >= 99) {
          return 99
        }
        return Math.min(100, next)
      })
    }, 110)

    return () => clearInterval(tick)
  }, [dropCount, onComplete])

  const handleSkipLoading = () => {
    if (!hasRestartedOnce) {
      setHasRestartedOnce(true)
      setProgress(0)
      setDropCount(0)
      setSkipNote(
        'HAHA! "Skip Loading" actually restarted loading from 0%. Press it again if you dare.'
      )
      return
    }
    onComplete()
  }

  return (
    <div className="sf-loader-overlay" role="status" aria-live="polite">
      <div className="sf-loader-box">
        <div className="sf-loader-badge">SPOTIFAIL™ INSTALLER v0.001-BETA</div>
        <h1 className="sf-loader-title">SpOtIfAiL™</h1>
        <p className="sf-loader-msg">{LOADING_MESSAGES[messageIndex]}</p>

        <div className="sf-progress-track" aria-label="Loading progress">
          <div
            className="sf-progress-fill"
            style={{ width: `${progress}%` }}
          />
          <span className="sf-progress-text">{progress}%</span>
        </div>

        <p className="sf-loader-drops">
          99% → 10% Betrayals Completed: {dropCount} / 2
        </p>

        {skipNote && <p className="sf-loader-note">{skipNote}</p>}

        <button
          type="button"
          className="sf-skip-btn"
          onClick={handleSkipLoading}
        >
          {hasRestartedOnce ? 'Skip Loading (For Real This Time)' : 'Skip Loading'}
        </button>
      </div>
    </div>
  )
}

export default SpotifailLoader
