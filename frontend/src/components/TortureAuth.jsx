import { useEffect, useRef, useState } from 'react'
import {
  fetchCurrentUser,
  loginUser,
  setStoredToken,
  signupUser,
} from '../api/authApi'
import screamingCatImg from '../assets/screaming-cat.jpg'
import vinylRecordImg from '../assets/vinyl-record.svg'
import albumBouncer1Img from '../assets/album-bouncer-1.svg'
import albumBouncer2Img from '../assets/album-bouncer-2.svg'
import './Login.css'

const LOGO_TEXT = 'SpOtIfAiL™'
const HEADING_TEXT = '🔥 AUTHENTICATION TORTURE CHAMBER 🔥'
const RAINBOW_COLORS = [
  '#FF0000',
  '#FF00FF',
  '#0000FF',
  '#00CC00',
  '#FF6600',
  '#9900FF',
  '#00FFFF',
]

const WHEEL_KEY_COLORS = [
  '#FF00FF',
  '#00FF00',
  '#FF0000',
  '#0000FF',
  '#FF6600',
  '#00FFFF',
  '#9900FF',
  '#FF1493',
]

const BASE_LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('')
const BASE_EXTRAS = [
  ...'0123456789@_.!#$-?'.split(''),
  '😈',
  '💀',
  '😭',
  '🔥',
  '🤡',
  '💩',
]

const TAUNTS = [
  'Physical keyboard detected. Nice try — suffer manually.',
  'Hands off the real keys! Only the Wheel of Misery is permitted.',
  'Cheating attempt logged. Your mouse finger is supposed to hurt.',
  'Ctrl+V? Keyboard typing? Not in Spotifail™.',
  'That real keyboard is purely decorative on this page.',
]

const MISS_TAUNTS = [
  'Missed! The key literally ran away from you.',
  'Airball! Aim better next revolution.',
  'You clicked empty void. The roulette wheel laughs in 360 degrees.',
  'Too slow! Try predicting orbital mechanics.',
]

const POPUP_ROASTS = [
  'Did you seriously think that password would pass?',
  'Security rejected your miserable attempt.',
  'Wrong again. Keep chasing those spinning keys.',
  'Unacceptable. Read the one rule you failed.',
  'Still broken. The Wheel of Misery awaits your tears.',
]

const CONGRATS_ROASTS = [
  '🎉 CONGRATS! You cleared 1 whole rule. Do not get excited.',
  '🎉 WOW! A single green checkmark! Only infinite pain left.',
  '🎉 MIRACLE! The spinning roulette spared you for 0.2 seconds.',
  '🎉 IMPRESSIVE! Your wrist is crying and we love it.',
]

const PARODY_ADS = [
  {
    text: 'PREMIUM++ — Pay ₹999 to use a normal keyboard!',
    cls: 'sf-auth-ad--1',
  },
  {
    text: '9 out of 10 users gave up!',
    cls: 'sf-auth-ad--2',
  },
  {
    text: 'Login faster by logging in faster!',
    cls: 'sf-auth-ad--3',
  },
  {
    text: 'Congratulations! You have unlocked more suffering.',
    cls: 'sf-auth-ad--4',
  },
  {
    text: '0% music. 100% authentication.',
    cls: 'sf-auth-ad--5',
  },
]

const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right']

function hasTwoSameUppercase(password) {
  const counts = {}
  for (const ch of password) {
    if (ch >= 'A' && ch <= 'Z') {
      counts[ch] = (counts[ch] || 0) + 1
      if (counts[ch] >= 2) return true
    }
  }
  return false
}

function buildPasswordRules(currentYear) {
  return [
    {
      id: 'number',
      label: 'Must include a number (0-9).',
      shortLabel: 'Includes a number',
      test: (pw) => /\d/.test(pw),
    },
    {
      id: 'lowercase',
      label: 'Must include a lowercase letter (a-z).',
      shortLabel: 'Includes lowercase letter',
      test: (pw) => /[a-z]/.test(pw),
    },
    {
      id: 'uppercase',
      label: 'Must include an uppercase letter (A-Z).',
      shortLabel: 'Includes uppercase letter',
      test: (pw) => /[A-Z]/.test(pw),
    },
    {
      id: 'two-same-uppercase',
      label: 'Must include two identical uppercase letters (e.g. AA or ZZ).',
      shortLabel: 'Two same uppercase letters',
      test: (pw) => hasTwoSameUppercase(pw),
    },
    {
      id: 'press-f',
      label: 'Press "F" to pay respect (capital F required in password).',
      shortLabel: 'Paid respect with "F"',
      test: (pw) => pw.includes('F'),
    },
    {
      id: 'emoji',
      label: 'Must include an emoji (catch one on the middle ring).',
      shortLabel: 'Includes an emoji',
      test: (pw) => /\p{Extended_Pictographic}/u.test(pw),
    },
    {
      id: 'current-year',
      label: `Must include the current year (${currentYear}).`,
      shortLabel: `Includes ${currentYear}`,
      test: (pw) => pw.includes(currentYear),
    },
    {
      id: 'max-length',
      label: 'Must be less than 13 characters (max 12).',
      shortLabel: 'Less than 13 characters',
      test: (pw) => {
        const len = Array.from(pw).length
        return len > 0 && len < 13
      },
    },
    {
      id: 'confirm-match',
      label: 'Password confirmation must match your password.',
      shortLabel: 'Confirmation matches',
      test: (pw, confirm) => confirm.length > 0 && confirm === pw,
    },
  ]
}

function evaluatePasswordRules(password, confirmPassword, rules) {
  const passedRules = []
  let activeRule = null

  for (const rule of rules) {
    if (rule.test(password, confirmPassword)) {
      passedRules.push(rule)
    } else {
      activeRule = rule
      break
    }
  }

  return { passedRules, activeRule }
}

function shuffleArray(items) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function createInitialLetters() {
  return shuffleArray(BASE_LETTERS)
}

function createInitialExtras() {
  return shuffleArray(BASE_EXTRAS)
}

function pickNextCorner(currentCorner) {
  const others = CORNERS.filter((corner) => corner !== currentCorner)
  return others[Math.floor(Math.random() * others.length)]
}

function computeNextSpeeds(prev) {
  const outerMag = 7 + Math.random() * 6
  const middleMag = 9 + Math.random() * 7
  const innerMag = 11 + Math.random() * 8

  return {
    outer: (prev.outer >= 0 ? -1 : 1) * outerMag,
    middle: (prev.middle >= 0 ? -1 : 1) * middleMag,
    inner: (prev.inner >= 0 ? -1 : 1) * innerMag,
  }
}

function formatFieldName(field) {
  if (field === 'confirmPassword') return 'confirm password'
  return field
}

function getCatMessage(totalKeyClicks, missCount, cheatCount, passedCount) {
  if (cheatCount > 0 && totalKeyClicks === 0) {
    return 'Even I could log in faster.'
  }
  if (totalKeyClicks === 0) {
    return 'JUST TYPE YOUR PASSWORD!'
  }
  if (totalKeyClicks === 1) {
    return 'Congratulations! You typed ONE letter.'
  }
  if (missCount >= 3 && missCount % 2 === 1) {
    return 'WHY ARE YOU SO SLOW?'
  }
  if (passedCount >= 5) {
    return 'You came here to listen to music, remember?'
  }
  const rotatingTaunts = [
    'WHY ARE YOU SO SLOW?',
    'Even I could log in faster.',
    'You came here to listen to music, remember?',
    'JUST TYPE YOUR PASSWORD!',
  ]
  return rotatingTaunts[totalKeyClicks % rotatingTaunts.length]
}

function PeekEyeButton({ visible, onStart, onEnd, label }) {
  return (
    <button
      type="button"
      className={`peek-eye-btn ${visible ? 'peek-eye-btn--active' : ''}`}
      aria-label={label}
      title="Hold to peek"
      onMouseDown={(e) => {
        e.stopPropagation()
        onStart()
      }}
      onMouseUp={(e) => {
        e.stopPropagation()
        onEnd()
      }}
      onMouseLeave={onEnd}
      onTouchStart={(e) => {
        e.stopPropagation()
        onStart()
      }}
      onTouchEnd={(e) => {
        e.stopPropagation()
        onEnd()
      }}
      onTouchCancel={onEnd}
      tabIndex={-1}
    >
      {visible ? (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ) : (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
          <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
          <line x1="2" y1="2" x2="22" y2="22" />
        </svg>
      )}
    </button>
  )
}

export function TortureAuth({
  mode = 'login',
  onBack,
  onSwitchMode,
  onAuthSuccess,
}) {
  const isSignup = mode === 'signup'
  const currentYear = String(new Date().getFullYear())
  const passwordRules = buildPasswordRules(currentYear)

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [activeField, setActiveField] = useState('username')
  const [isCaps, setIsCaps] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [hasStartedPassword, setHasStartedPassword] = useState(false)

  const [letters, setLetters] = useState(createInitialLetters)
  const [extras, setExtras] = useState(createInitialExtras)

  const [clicksUntilScramble, setClicksUntilScramble] = useState(5)
  const [cheatCount, setCheatCount] = useState(0)
  const [crimeWindowOpen, setCrimeWindowOpen] = useState(false)
  const [missCount, setMissCount] = useState(0)
  const [totalKeyClicks, setTotalKeyClicks] = useState(0)
  const [lastKey, setLastKey] = useState('')
  const [statusMessage, setStatusMessage] = useState(
    'Physical keyboards are banned. Click a field, then spin the Wheel of Misery.'
  )
  const [popupOpen, setPopupOpen] = useState(false)
  const [popupPulse, setPopupPulse] = useState(0)
  const [confettiKey, setConfettiKey] = useState(0)
  const [congratsBanner, setCongratsBanner] = useState('')

  const [submitCorner, setSubmitCorner] = useState(() => pickNextCorner(null))
  const [completedUser, setCompletedUser] = useState(null)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [ringSpeeds, setRingSpeeds] = useState({
    outer: 9,
    middle: -12,
    inner: 15,
  })

  const startTimeRef = useRef(null)
  const isSubmittingRef = useRef(false)
  const isMountedRef = useRef(true)
  const outerRingRef = useRef(null)
  const middleRingRef = useRef(null)
  const innerRingRef = useRef(null)
  const speedsRef = useRef(ringSpeeds)

  const anglesRef = useRef({
    outer: 0,
    middle: 0,
    inner: 0,
  })

  const isPeeking = showPassword || showConfirm
  const { passedRules, activeRule } = evaluatePasswordRules(
    password,
    confirmPassword,
    passwordRules
  )
  const passwordLength = Array.from(password).length

  useEffect(() => {
    speedsRef.current = ringSpeeds
  }, [ringSpeeds])

  useEffect(() => {
    isMountedRef.current = true
    startTimeRef.current = Date.now()
    return () => {
      isMountedRef.current = false
    }
  }, [])

  // Teleport the Submit button to a random corner every 2 seconds
  useEffect(() => {
    if (completedUser) return undefined

    const intervalId = setInterval(() => {
      setSubmitCorner((prev) => pickNextCorner(prev))
    }, 2000)

    return () => clearInterval(intervalId)
  }, [completedUser])

  // Continuous slow orbital rotation for all three keyboard rings
  useEffect(() => {
    if (completedUser) return undefined

    let frameId = 0
    let lastTime = performance.now()

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1)
      lastTime = now

      const speeds = speedsRef.current
      const angles = anglesRef.current
      angles.outer = (angles.outer + speeds.outer * dt) % 360
      angles.middle = (angles.middle + speeds.middle * dt) % 360
      angles.inner = (angles.inner + speeds.inner * dt) % 360

      if (outerRingRef.current) {
        outerRingRef.current.style.transform = `rotate(${angles.outer}deg)`
      }
      if (middleRingRef.current) {
        middleRingRef.current.style.transform = `rotate(${angles.middle}deg)`
      }
      if (innerRingRef.current) {
        innerRingRef.current.style.transform = `rotate(${angles.inner}deg)`
      }

      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [completedUser])

  // Block physical keyboard typing anywhere on the page
  useEffect(() => {
    if (completedUser) return undefined

    const handleGlobalKeyDown = (event) => {
      if (
        event.key === 'F5' ||
        event.key === 'F12' ||
        (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'i') ||
        (event.ctrlKey && event.key.toLowerCase() === 'r')
      ) {
        return
      }

      event.preventDefault()
      event.stopPropagation()

      setCrimeWindowOpen(true)
      setCheatCount((prev) => {
        const next = prev + 1
        setStatusMessage(`${TAUNTS[next % TAUNTS.length]} (Violations: ${next})`)
        return next
      })
    }

    window.addEventListener('keydown', handleGlobalKeyDown, { capture: true })
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown, { capture: true })
    }
  }, [completedUser])

  const triggerBlockedInput = (event) => {
    event.preventDefault()
    event.stopPropagation()
    setCrimeWindowOpen(true)
    setCheatCount((prev) => {
      const next = prev + 1
      setStatusMessage(`${TAUNTS[next % TAUNTS.length]} (Violations: ${next})`)
      return next
    })
  }

  const perturbRings = () => {
    setRingSpeeds(computeNextSpeeds)
  }

  const evaluateAndPopupAfterChange = (
    prevPassword,
    prevConfirm,
    nextPassword,
    nextConfirm,
    forceCheck
  ) => {
    if (!forceCheck && !hasStartedPassword) return
    const prevResult = evaluatePasswordRules(
      prevPassword,
      prevConfirm,
      passwordRules
    )
    const nextResult = evaluatePasswordRules(
      nextPassword,
      nextConfirm,
      passwordRules
    )

    if (nextResult.passedRules.length > prevResult.passedRules.length) {
      setConfettiKey((prev) => {
        const next = prev + 1
        setCongratsBanner(CONGRATS_ROASTS[next % CONGRATS_ROASTS.length])
        return next
      })
    }

    if (nextResult.activeRule) {
      setPopupOpen(true)
      setPopupPulse((prev) => prev + 1)
    } else {
      setPopupOpen(false)
    }
  }

  const applyFieldMutation = (computeNextValue) => {
    if (activeField === 'username') {
      setUsername((prev) => computeNextValue(prev))
      return
    }
    if (activeField === 'email') {
      setEmail((prev) => computeNextValue(prev))
      return
    }

    setHasStartedPassword(true)
    if (activeField === 'password') {
      const nextPassword = computeNextValue(password)
      setPassword(nextPassword)
      evaluateAndPopupAfterChange(
        password,
        confirmPassword,
        nextPassword,
        confirmPassword,
        true
      )
    } else {
      const nextConfirm = computeNextValue(confirmPassword)
      setConfirmPassword(nextConfirm)
      evaluateAndPopupAfterChange(
        password,
        confirmPassword,
        password,
        nextConfirm,
        true
      )
    }
  }

  const registerSuccessfulKeyAction = (label) => {
    setLastKey(label)
    setTotalKeyClicks((prev) => prev + 1)
    perturbRings()

    const targetLabel = formatFieldName(activeField)

    setClicksUntilScramble((prev) => {
      if (prev <= 1) {
        setLetters(createInitialLetters())
        setExtras(createInitialExtras())
        setStatusMessage(
          'Security Scramble! All casino segments reshuffled and spin reversed.'
        )
        return 5
      }
      setStatusMessage(
        `Typed "${label}" into ${targetLabel}. Spin REVERSED! Scramble in ${prev - 1} clicks.`
      )
      return prev - 1
    })
  }

  const handleCharacterClick = (event, rawChar) => {
    event.stopPropagation()
    const isAsciiLetter = rawChar >= 'a' && rawChar <= 'z'
    const char = isAsciiLetter && isCaps ? rawChar.toUpperCase() : rawChar
    applyFieldMutation((prev) => prev + char)
    registerSuccessfulKeyAction(char)
  }

  const handleBackspace = (event) => {
    event.stopPropagation()
    applyFieldMutation((prev) => {
      const chars = Array.from(prev)
      chars.pop()
      return chars.join('')
    })
    registerSuccessfulKeyAction('BKSP')
  }

  const handleSpace = (event) => {
    event.stopPropagation()
    applyFieldMutation((prev) => `${prev} `)
    registerSuccessfulKeyAction('SPACE')
  }

  const handleToggleCaps = (event) => {
    event.stopPropagation()
    setIsCaps((prev) => {
      const next = !prev
      setLastKey(next ? 'CAPS ON' : 'caps off')
      return next
    })
    perturbRings()
    setStatusMessage('Caps toggled — and the vinyl roulette spun the other way.')
  }

  const handleSwitchField = (event) => {
    event.stopPropagation()
    const order = isSignup
      ? ['username', 'email', 'password', 'confirmPassword']
      : ['username', 'password', 'confirmPassword']
    setActiveField((prev) => {
      const idx = order.indexOf(prev)
      const next = order[(idx + 1) % order.length]
      setStatusMessage(`Target switched to ${formatFieldName(next).toUpperCase()}.`)
      return next
    })
    perturbRings()
  }

  const handleClearActive = (event) => {
    event.stopPropagation()
    applyFieldMutation(() => '')
    setLastKey('WIPED')
    perturbRings()
    setStatusMessage(
      `Cleared ${formatFieldName(activeField)}. Hope you enjoy starting over!`
    )
  }

  const handleWheelMiss = () => {
    setMissCount((prev) => {
      const next = prev + 1
      setStatusMessage(`${MISS_TAUNTS[next % MISS_TAUNTS.length]} (Misses: ${next})`)
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (isSubmittingRef.current) {
      return
    }

    if (username.trim().length < 3) {
      setActiveField('username')
      setStatusMessage(
        'ACCESS DENIED: You have not suffered enough. (Username needs at least 3 chars!)'
      )
      return
    }

    if (isSignup && (!email.includes('@') || !email.includes('.'))) {
      setActiveField('email')
      setStatusMessage(
        'ACCESS DENIED: You have not suffered enough. (Email needs "@" and "."!)'
      )
      return
    }

    setHasStartedPassword(true)
    if (activeRule) {
      setActiveField(
        activeRule.id === 'confirm-match' ? 'confirmPassword' : 'password'
      )
      setPopupOpen(true)
      setPopupPulse((prev) => prev + 1)
      setStatusMessage(
        `ACCESS DENIED: You have not suffered enough. (${activeRule.label})`
      )
      return
    }

    isSubmittingRef.current = true
    setStatusMessage(
      isSignup
        ? 'Contacting Spotifail™ servers to register your suffering...'
        : 'Contacting Spotifail™ servers to verify your credentials...'
    )

    try {
      const authData = isSignup
        ? await signupUser({
            username: username.trim(),
            email: email.trim(),
            password,
            confirmPassword,
          })
        : await loginUser({
            identifier: username.trim(),
            password,
          })

      setStoredToken(authData.token)

      let verifiedUser = authData.user
      try {
        const meData = await fetchCurrentUser(authData.token)
        if (meData?.user) {
          verifiedUser = meData.user
        }
      } catch {
        // Keep user returned by signup/login if /me check fails unexpectedly
      }

      if (!isMountedRef.current) return

      onAuthSuccess?.({ token: authData.token, user: verifiedUser })

      const totalSeconds = Math.max(
        1,
        Math.round((Date.now() - (startTimeRef.current ?? Date.now())) / 1000)
      )
      setElapsedSeconds(totalSeconds)
      setPopupOpen(false)
      setCrimeWindowOpen(false)
      setCompletedUser(verifiedUser?.username || username.trim())
    } catch (err) {
      if (!isMountedRef.current) return
      setStatusMessage(
        `ACCESS DENIED: ${err?.message || 'Authentication request failed.'}`
      )
    } finally {
      isSubmittingRef.current = false
    }
  }

  const handleResetAll = () => {
    setUsername('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setActiveField('username')
    setIsCaps(false)
    setShowPassword(false)
    setShowConfirm(false)
    setHasStartedPassword(false)
    setLetters(createInitialLetters())
    setExtras(createInitialExtras())
    setClicksUntilScramble(5)
    setCheatCount(0)
    setCrimeWindowOpen(false)
    setMissCount(0)
    setTotalKeyClicks(0)
    setLastKey('')
    setPopupOpen(false)
    setPopupPulse(0)
    setConfettiKey(0)
    setCongratsBanner('')
    setSubmitCorner(pickNextCorner(null))
    setCompletedUser(null)
    startTimeRef.current = Date.now()
    setStatusMessage('Fresh suffering initialized. Good luck.')
  }

  const renderRingKeys = (items, radiusPx, variant, onItemClick) =>
    items.map((item, index) => {
      const angle = (360 / items.length) * index
      const displayLabel =
        variant === 'letter' && isCaps ? item.toUpperCase() : item
      const bgColor = WHEEL_KEY_COLORS[index % WHEEL_KEY_COLORS.length]
      const textColor =
        bgColor === '#00FF00' || bgColor === '#00FFFF' ? '#0000FF' : '#FFFF00'

      return (
        <button
          key={`${variant}-${item}-${index}`}
          type="button"
          className={`wheel-key wheel-key--${variant}`}
          style={{
            backgroundColor: bgColor,
            color: textColor,
            transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-${radiusPx}px)`,
          }}
          onClick={(event) => onItemClick(event, item)}
          tabIndex={-1}
        >
          {displayLabel}
        </button>
      )
    })

  const innerActions = [
    { id: 'bksp', label: 'BKSP', handler: handleBackspace, danger: false },
    { id: 'space', label: 'SPC', handler: handleSpace, danger: false },
    {
      id: 'caps',
      label: isCaps ? 'abc' : 'ABC',
      handler: handleToggleCaps,
      danger: false,
      activeCaps: isCaps,
    },
    { id: 'swap', label: 'FIELD', handler: handleSwitchField, danger: false },
    { id: 'clear', label: 'WIPE', handler: handleClearActive, danger: true },
  ]

  const hubFieldMap = {
    username: 'USER',
    email: 'MAIL',
    password: 'PASS',
    confirmPassword: 'CONF',
  }

  const submitSubLabel = isSignup
    ? '(Also known as Sign Up)'
    : '(Also known as Login)'
  const catSpeech = getCatMessage(
    totalKeyClicks,
    missCount,
    cheatCount,
    passedRules.length
  )
  const spinDirectionText =
    ringSpeeds.outer >= 0 ? '↻ SLOW CLOCKWISE' : '↺ SLOW COUNTER-CLOCKWISE'

  const renderDecorLayer = () => (
    <div className="auth-decor-layer" aria-hidden="true">
      <span className="auth-note auth-note--1">♪</span>
      <span className="auth-note auth-note--2">♫</span>
      <span className="auth-note auth-note--3">♬</span>
      <span className="auth-note auth-note--4">♩</span>

      <img
        src={vinylRecordImg}
        alt=""
        className="auth-floating-vinyl auth-floating-vinyl--1"
      />
      <img
        src={vinylRecordImg}
        alt=""
        className="auth-floating-vinyl auth-floating-vinyl--2"
      />
      <img
        src={albumBouncer1Img}
        alt=""
        className="auth-bouncing-album auth-bouncing-album--1"
      />
      <img
        src={albumBouncer2Img}
        alt=""
        className="auth-bouncing-album auth-bouncing-album--2"
      />
    </div>
  )

  if (completedUser) {
    return (
      <div className="login-shell">
        {renderDecorLayer()}

        <header className="auth-cursed-header">
          <div className="auth-header-bar">
            <div className="auth-logo-spin" aria-label="Spotifail logo">
              {LOGO_TEXT.split('').map((ch, idx) => (
                <span
                  key={`vlogo-${idx}`}
                  style={{ color: RAINBOW_COLORS[idx % RAINBOW_COLORS.length] }}
                >
                  {ch}
                </span>
              ))}
            </div>
            {onBack && (
              <button type="button" className="login-link-btn" onClick={onBack}>
                Back to Spotifail Home
              </button>
            )}
          </div>
        </header>

        <main className="login-main">
          <section className="login-success-card" aria-live="polite">
            <span className="login-badge">IMPOSSIBLE SURVIVAL CONFIRMED</span>
            <h1>
              {isSignup
                ? `Account Created, ${completedUser}!`
                : `Welcome, ${completedUser}!`}
            </h1>
            <p className="login-subtitle">
              {isSignup
                ? `Somehow you registered (${email.trim()}) using a spinning casino vinyl keyboard and survived all 9 absurd password rules.`
                : 'Against all casino odds, you defeated the Wheel of Misery and all 9 password rules. Spotifail™ still refuses to play a song you actually like.'}
            </p>

            <div className="survival-stats">
              <div className="survival-stat">
                <span className="survival-stat__value">{elapsedSeconds}s</span>
                <span className="survival-stat__label">Time Suffered</span>
              </div>
              <div className="survival-stat">
                <span className="survival-stat__value">{totalKeyClicks}</span>
                <span className="survival-stat__label">Keys Captured</span>
              </div>
              <div className="survival-stat">
                <span className="survival-stat__value">{missCount}</span>
                <span className="survival-stat__label">Missed Clicks</span>
              </div>
              <div className="survival-stat">
                <span className="survival-stat__value">{cheatCount}</span>
                <span className="survival-stat__label">Keyboard Crimes</span>
              </div>
            </div>

            <div className="login-success-actions">
              <button
                type="button"
                className="win98-btn win98-btn--green"
                onClick={handleResetAll}
              >
                Suffer Again
              </button>
              {onSwitchMode && (
                <button
                  type="button"
                  className="win98-btn win98-btn--pink"
                  onClick={onSwitchMode}
                >
                  {isSignup ? 'Now Try Login' : 'Go to Signup'}
                </button>
              )}
              {onBack && (
                <button
                  type="button"
                  className="win98-btn win98-btn--blue"
                  onClick={onBack}
                >
                  Escape to Home
                </button>
              )}
            </div>
          </section>
        </main>

        <footer className="auth-chaotic-footer">
          <p>Spotifail™ | Music at your inconvenience</p>
          <p>Usability is for the weak. | Best viewed with eyes closed.</p>
          <p>Copyright © 2099</p>
        </footer>
      </div>
    )
  }

  return (
    <div className="login-shell">
      {renderDecorLayer()}

      {/* Header */}
      <header className="auth-cursed-header">
        <div className="auth-header-bar">
          <div className="auth-logo-spin" aria-label="Spotifail rotating logo">
            {LOGO_TEXT.split('').map((ch, idx) => (
              <span
                key={`logo-${idx}`}
                style={{ color: RAINBOW_COLORS[idx % RAINBOW_COLORS.length] }}
              >
                {ch}
              </span>
            ))}
          </div>

          <div className="auth-win98-tag">
            <span>WIN98_AUTH_HELL.EXE [{isSignup ? 'SIGNUP' : 'LOGIN'}]</span>
          </div>

          <div className="auth-header-stats">
            <span>CRIMES: {cheatCount}</span>
            <span>MISSES: {missCount}</span>
            <span>SCRAMBLE IN: {clicksUntilScramble}</span>
          </div>
        </div>

        <h1 className="auth-mega-title">
          {HEADING_TEXT.split('').map((ch, idx) => (
            <span
              key={`head-${idx}`}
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

        <p className="auth-mega-subtitle">
          All this suffering just to listen to a song.
        </p>

        <div className="auth-marquee-bar" role="region" aria-label="Illegal keyboard warning">
          <div className="auth-marquee-track">
            <span>
              ⚠ REAL KEYBOARDS ARE ILLEGAL HERE ⚠ &nbsp;&nbsp;&nbsp; ⚠ REAL
              KEYBOARDS ARE ILLEGAL HERE ⚠ &nbsp;&nbsp;&nbsp; ⚠ REAL KEYBOARDS
              ARE ILLEGAL HERE ⚠
            </span>
          </div>
        </div>
      </header>

      {/* Retro Win98 Keyboard Crime Window */}
      {crimeWindowOpen && (
        <div
          className="crime-modal"
          role="alertdialog"
          aria-modal="false"
          aria-label="Keyboard crime detected"
        >
          <div className="win98-titlebar">
            <span>🚨 KEYBOARD CRIME DETECTED 🚨</span>
            <button
              type="button"
              className="win98-x"
              onClick={() => setCrimeWindowOpen(false)}
              aria-label="Close warning"
            >
              ×
            </button>
          </div>
          <div className="crime-modal__body">
            <p className="crime-modal__msg">
              How dare you attempt to use a normal keyboard?
            </p>
            <p className="crime-modal__count">
              Criminal Record: {cheatCount} keyboard offense(s) logged!
            </p>
            <button
              type="button"
              className="win98-btn win98-btn--red"
              onClick={() => setCrimeWindowOpen(false)}
            >
              I REGRET MY ACTIONS
            </button>
          </div>
        </div>
      )}

      {/* Nagging Password Rule Violation Popup */}
      {popupOpen && activeRule && (
        <aside
          key={popupPulse}
          className="rule-popup"
          role="alertdialog"
          aria-live="assertive"
          aria-label="Password rule violation"
        >
          <div className="win98-titlebar win98-titlebar--red">
            <span>
              RULE VIOLATION ({passedRules.length + 1}/{passwordRules.length})
            </span>
            <button
              type="button"
              className="win98-x"
              onClick={() => setPopupOpen(false)}
              title="Dismiss until next keystroke"
            >
              ×
            </button>
          </div>
          <div className="rule-popup__body">
            <p className="rule-popup__roast">
              {POPUP_ROASTS[popupPulse % POPUP_ROASTS.length]}
            </p>
            <p className="rule-popup__rule">{activeRule.label}</p>
            <button
              type="button"
              className="rule-popup__ack"
              onClick={() => setPopupOpen(false)}
            >
              Fine, I&apos;ll Suffer
            </button>
          </div>
        </aside>
      )}

      <main className="login-main">
        <div className="login-workspace">
          {/* LEFT COLUMN: Screaming Cat Mascot + Parody Ads */}
          <aside className="cat-mascot-column" aria-label="Screaming cat mascot and ads">
            <div className="cat-mascot-card">
              <div className="cat-speech-bubble" aria-live="polite">
                {catSpeech}
              </div>
              <img
                src={screamingCatImg}
                alt="Screaming confused cat wearing headphones"
                className="cat-mascot-img"
              />
              <span className="cat-mascot-tag">
                OFFICIAL SPOTIFAIL™ TECH SUPPORT
              </span>
            </div>

            {PARODY_ADS.slice(0, 3).map((ad) => (
              <div
                key={ad.text}
                className={`sf-auth-ad ${ad.cls}`}
                onClick={() =>
                  setStatusMessage(`AD CLICKED: "${ad.text}" (No refunds.)`)
                }
              >
                <span className="sf-auth-ad__badge">SPONSORED MISERY</span>
                <p>{ad.text}</p>
              </div>
            ))}
          </aside>

          {/* CENTER COLUMN: Fields + Wheel of Misery */}
          <section className="login-card" aria-label="Hostile authentication form">
            <form className="login-form" onSubmit={handleSubmit} noValidate>
              {/* Preserved unusual order: Password, Confirm Password, (Email on Signup), Username */}
              <div
                className={`field-box field-box--password ${activeField === 'password' ? 'field-box--active' : ''}`}
                onClick={() => {
                  setActiveField('password')
                  setHasStartedPassword(true)
                }}
              >
                <div className="field-box__top">
                  <label
                    htmlFor={`torture-${mode}-password`}
                    className="label-huge"
                  >
                    Password (Good luck remembering it){' '}
                    {activeField === 'password' && '◀ ACTIVE'}
                  </label>
                  <span className="char-counter">({passwordLength} chars)</span>
                </div>
                <div className="input-with-eye">
                  <input
                    id={`torture-${mode}-password`}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    readOnly
                    autoComplete="off"
                    spellCheck={false}
                    tabIndex={-1}
                    placeholder="Begin your suffering…"
                    onFocus={() => setActiveField('password')}
                    onKeyDown={triggerBlockedInput}
                    onBeforeInput={triggerBlockedInput}
                    onPaste={triggerBlockedInput}
                    onDrop={triggerBlockedInput}
                    onContextMenu={(e) => e.preventDefault()}
                  />
                  <PeekEyeButton
                    visible={showPassword}
                    label="Hold to peek password"
                    onStart={() => setShowPassword(true)}
                    onEnd={() => setShowPassword(false)}
                  />
                </div>
              </div>

              <div
                className={`field-box field-box--confirm ${activeField === 'confirmPassword' ? 'field-box--active' : ''}`}
                onClick={() => {
                  setActiveField('confirmPassword')
                  setHasStartedPassword(true)
                }}
              >
                <div className="field-box__top">
                  <label
                    htmlFor={`torture-${mode}-confirm-password`}
                    className="label-tiny"
                  >
                    Confirm Password (Yes, again){' '}
                    {activeField === 'confirmPassword' && '◀ ACTIVE'}
                  </label>
                </div>
                <div className="input-with-eye">
                  <input
                    id={`torture-${mode}-confirm-password`}
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    readOnly
                    autoComplete="off"
                    spellCheck={false}
                    tabIndex={-1}
                    placeholder="Suffer exactly the same way again…"
                    onFocus={() => setActiveField('confirmPassword')}
                    onKeyDown={triggerBlockedInput}
                    onBeforeInput={triggerBlockedInput}
                    onPaste={triggerBlockedInput}
                    onDrop={triggerBlockedInput}
                    onContextMenu={(e) => e.preventDefault()}
                  />
                  <PeekEyeButton
                    visible={showConfirm}
                    label="Hold to peek confirm password"
                    onStart={() => setShowConfirm(true)}
                    onEnd={() => setShowConfirm(false)}
                  />
                </div>
              </div>

              {isSignup && (
                <div
                  className={`field-box field-box--email ${activeField === 'email' ? 'field-box--active' : ''}`}
                  onClick={() => setActiveField('email')}
                >
                  <div className="field-box__top">
                    <label
                      htmlFor="torture-signup-email"
                      className="label-medium"
                    >
                      Email (For 800 daily spam newsletters){' '}
                      {activeField === 'email' && '◀ ACTIVE'}
                    </label>
                  </div>
                  <input
                    id="torture-signup-email"
                    type={isPeeking ? 'password' : 'email'}
                    value={email}
                    readOnly
                    autoComplete="off"
                    spellCheck={false}
                    tabIndex={-1}
                    placeholder="Hunt @ and . on the roulette wheel…"
                    onFocus={() => setActiveField('email')}
                    onKeyDown={triggerBlockedInput}
                    onBeforeInput={triggerBlockedInput}
                    onPaste={triggerBlockedInput}
                    onDrop={triggerBlockedInput}
                    onContextMenu={(e) => e.preventDefault()}
                  />
                </div>
              )}

              <div
                className={`field-box field-box--username ${activeField === 'username' ? 'field-box--active' : ''}`}
                onClick={() => setActiveField('username')}
              >
                <div className="field-box__top">
                  <label
                    htmlFor={`torture-${mode}-username`}
                    className="label-weird"
                  >
                    Username (Your identity is irrelevant){' '}
                    {activeField === 'username' && '◀ ACTIVE'}
                  </label>
                  <span className="field-hint">
                    {isPeeking
                      ? 'HIDDEN while peeking!'
                      : lastKey
                        ? `Last hit: ${lastKey}`
                        : 'Click box to aim'}
                  </span>
                </div>
                <input
                  id={`torture-${mode}-username`}
                  type={isPeeking ? 'password' : 'text'}
                  value={username}
                  readOnly
                  autoComplete="off"
                  spellCheck={false}
                  tabIndex={-1}
                  placeholder="Who even are you?"
                  onFocus={() => setActiveField('username')}
                  onKeyDown={triggerBlockedInput}
                  onBeforeInput={triggerBlockedInput}
                  onPaste={triggerBlockedInput}
                  onDrop={triggerBlockedInput}
                  onContextMenu={(e) => e.preventDefault()}
                />
              </div>

              {hasStartedPassword && activeRule && (
                <div className="active-rule-banner" role="alert">
                  <span className="active-rule-banner__badge">
                    ACTIVE RULE ({passedRules.length + 1}/{passwordRules.length})
                  </span>
                  <p className="active-rule-banner__text">{activeRule.label}</p>
                </div>
              )}

              {hasStartedPassword && !activeRule && (
                <div className="active-rule-banner active-rule-banner--clear">
                  <span className="active-rule-banner__badge">ALL RULES PASSED</span>
                  <p className="active-rule-banner__text">
                    Fine. All 9 rules satisfied. Now catch END MY SUFFERING!
                  </p>
                </div>
              )}

              <p className="torture-status" role="status" aria-live="polite">
                {statusMessage}
              </p>

              {/* WHEEL OF MISERY: keyboard wheel at top of its card, text below */}
              <div className="wheel-section">
                <div className="wheel-pointer-wrap" aria-hidden="true">
                  <div className="wheel-pointer" />
                </div>

                <div className="wheel-stage" onClick={handleWheelMiss}>
                  <div className="wheel-crosshair" aria-hidden="true" />

                  <div ref={outerRingRef} className="wheel-ring wheel-ring--outer">
                    {renderRingKeys(letters, 198, 'letter', handleCharacterClick)}
                  </div>

                  <div ref={middleRingRef} className="wheel-ring wheel-ring--middle">
                    {renderRingKeys(extras, 136, 'extra', handleCharacterClick)}
                  </div>

                  <div ref={innerRingRef} className="wheel-ring wheel-ring--inner">
                    {innerActions.map((action, index) => {
                      const angle = (360 / innerActions.length) * index
                      return (
                        <button
                          key={action.id}
                          type="button"
                          className={`wheel-key wheel-key--action ${action.danger ? 'wheel-key--danger' : ''} ${action.activeCaps ? 'wheel-key--caps-on' : ''}`}
                          style={{
                            transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-72px)`,
                          }}
                          onClick={action.handler}
                          tabIndex={-1}
                        >
                          {action.label}
                        </button>
                      )
                    })}
                  </div>

                  <div
                    className="wheel-hub"
                    onClick={(event) => {
                      event.stopPropagation()
                      setLetters(createInitialLetters())
                      setExtras(createInitialExtras())
                      perturbRings()
                      setStatusMessage(
                        'Manual Chaos Triggered! Enjoy the new roulette layout.'
                      )
                    }}
                    title="Scramble keys"
                  >
                    <span className="wheel-hub__hole" aria-hidden="true" />
                    <span>{hubFieldMap[activeField]}</span>
                    <small>{isCaps ? 'UPPER' : 'lower'}</small>
                  </div>
                </div>

                <div className="wheel-case-controls">
                  <button
                    type="button"
                    className={`wheel-case-btn ${isCaps ? 'wheel-case-btn--active' : ''}`}
                    onClick={handleToggleCaps}
                    tabIndex={-1}
                  >
                    {isCaps
                      ? '🔠 UPPERCASE (A-Z) ON — Click for a-z'
                      : '🔡 lowercase (a-z) — Click for UPPERCASE (A-Z)'}
                  </button>
                </div>

                <svg
                  className="wheel-curved-title"
                  viewBox="0 0 460 88"
                  aria-label="The Wheel of Misery"
                >
                  <defs>
                    <path
                      id={`wheel-arc-${mode}`}
                      d="M 24 78 Q 230 4 436 78"
                    />
                  </defs>
                  <text>
                    <textPath
                      href={`#wheel-arc-${mode}`}
                      startOffset="50%"
                      textAnchor="middle"
                    >
                      🎡 THE WHEEL OF MISERY 🎡
                    </textPath>
                  </text>
                </svg>

                <p className="wheel-subtitle">
                  Spin your way to emotional damage. ({spinDirectionText})
                </p>
              </div>

              <div className="login-submit-hint">
                Catch the bouncing &ldquo;END MY SUFFERING&rdquo; button — it
                teleports to a random corner every 2 seconds!
              </div>

              <button
                type="submit"
                className={`login-submit-btn login-submit-btn--corner login-submit-btn--${submitCorner}`}
              >
                <span className="login-submit-btn__main">END MY SUFFERING</span>
                <span className="login-submit-btn__sub">{submitSubLabel}</span>
              </button>
            </form>
          </section>

          {/* RIGHT COLUMN: Suffering Scoreboard + Remaining Parody Ads */}
          <aside className="scoreboard-column" aria-label="Suffering scoreboard">
            <div className="rules-side-panel">
              <div className="win98-titlebar">
                <span>🏆 SUFFERING SCOREBOARD</span>
                <span className="scoreboard-ratio">
                  {passedRules.length}/{passwordRules.length}
                </span>
              </div>

              {confettiKey > 0 && congratsBanner && (
                <div key={confettiKey} className="confetti-box" role="status">
                  <div className="confetti-burst" aria-hidden="true">
                    <span className="confetti-piece c1">■</span>
                    <span className="confetti-piece c2">●</span>
                    <span className="confetti-piece c3">▲</span>
                    <span className="confetti-piece c4">★</span>
                    <span className="confetti-piece c5">◆</span>
                    <span className="confetti-piece c6">■</span>
                  </div>
                  <p>{congratsBanner}</p>
                </div>
              )}

              <ul className="scoreboard-stats">
                <li>
                  <span>Emotional damage:</span>
                  <strong>87%</strong>
                </li>
                <li>
                  <span>Patience remaining:</span>
                  <strong>2%</strong>
                </li>
                <li>
                  <span>Songs listened to:</span>
                  <strong>0</strong>
                </li>
                <li>
                  <span>Estimated login time:</span>
                  <strong>Eventually</strong>
                </li>
                <li>
                  <span>Keyboard crimes:</span>
                  <strong>{cheatCount}</strong>
                </li>
              </ul>

              <div className="scoreboard-rules">
                <h3>VALIDATION CHECKLIST</h3>
                {passedRules.length === 0 && !hasStartedPassword ? (
                  <p className="rules-side-panel__empty">
                    No rules passed yet. Start suffering in Password to reveal
                    your doom one rule at a time.
                  </p>
                ) : (
                  <ul className="rules-tick-list">
                    {passedRules.map((rule) => (
                      <li key={rule.id} className="rules-tick-item">
                        <span className="rules-mark rules-mark--pass" aria-hidden="true">
                          ✔
                        </span>
                        <span>{rule.shortLabel}</span>
                      </li>
                    ))}
                    {hasStartedPassword && activeRule && (
                      <li className="rules-fail-item">
                        <span className="rules-mark rules-mark--fail" aria-hidden="true">
                          ✖
                        </span>
                        <span>{activeRule.label}</span>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            </div>

            {PARODY_ADS.slice(3).map((ad) => (
              <div
                key={ad.text}
                className={`sf-auth-ad ${ad.cls}`}
                onClick={() =>
                  setStatusMessage(`AD CLICKED: "${ad.text}" (No refunds.)`)
                }
              >
                <span className="sf-auth-ad__badge">SPECIAL OFFER!</span>
                <p>{ad.text}</p>
              </div>
            ))}
          </aside>
        </div>
      </main>

      <nav className="login-bottom-nav" aria-label="Auth page navigation">
        <span className="login-bottom-nav__note">
          Spotifail™ Auth Torture — Click Escape if you surrender.
        </span>
        <div className="login-bottom-nav__actions">
          {onSwitchMode && (
            <button
              type="button"
              className="win98-btn win98-btn--pink"
              onClick={onSwitchMode}
            >
              {isSignup ? 'Switch to Login' : 'Switch to Signup'}
            </button>
          )}
          {onBack && (
            <button
              type="button"
              className="win98-btn win98-btn--blue"
              onClick={onBack}
            >
              Give Up &amp; Return Home
            </button>
          )}
        </div>
      </nav>

      <footer className="auth-chaotic-footer">
        <p>Spotifail™ | Music at your inconvenience</p>
        <p>Usability is for the weak.</p>
        <p>Best viewed with eyes closed.</p>
        <p>Copyright © 2099</p>
      </footer>
    </div>
  )
}

export default TortureAuth
