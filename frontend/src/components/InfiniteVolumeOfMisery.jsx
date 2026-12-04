import { useCallback, useEffect, useRef, useState } from 'react'
import './InfiniteVolumeOfMisery.css'

const VOLUME_STATES = {
  ATTACHED: 'ATTACHED',
  DETACHED_DRAGGING: 'DETACHED_DRAGGING',
  BOUNCING: 'BOUNCING',
  CAUGHT: 'CAUGHT',
}

const BOUNCING_MESSAGES = [
  'Your volume knob has resigned.',
  'Catch me if you can!',
  'Congratulations! You are now playing basketball.',
  'You wanted music. We gave you physics.',
  'Volume control is a privilege, not a right.',
  'Please return the knob to its natural habitat.',
]

const TRAIL_NOTES = ['♪', '♫', '♬', '♩', '♯']
const TRAIL_COLORS = ['#ff00ff', '#00ff00', '#ffff00', '#00ffff', '#9900ff']

const VISIBLE_KNOB_SIZE = 40
const HITBOX_SIZE = 60
const KNOB_INSET = (HITBOX_SIZE - VISIBLE_KNOB_SIZE) / 2
const GRAVITY = 920 // px/s^2
const MAX_SPEED = 760 // px/s (catchable)
const MIN_BOUNCE_SPEED = 360 // px/s (controlled energy replenishment)
const CURSOR_SLOW_RADIUS = 60 // px
const DETACH_TOLERANCE = 8 // px beyond any track edge before detaching
const RETURN_SNAP_DISTANCE = 25 // px around the volume track
const GLOW_ZONE_PAD = 110

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function getViewportBounds() {
  if (typeof window === 'undefined') {
    return { minX: -KNOB_INSET, maxX: 800, minY: -KNOB_INSET, maxY: 600 }
  }
  return {
    minX: -KNOB_INSET,
    maxX: Math.max(-KNOB_INSET, window.innerWidth - VISIBLE_KNOB_SIZE - KNOB_INSET),
    minY: -KNOB_INSET,
    maxY: Math.max(-KNOB_INSET, window.innerHeight - VISIBLE_KNOB_SIZE - KNOB_INSET),
  }
}

function VinylKnobGraphic({ angle = 0, scaleX = 1, scaleY = 1, highlighted = false }) {
  return (
    <div
      className={`ivm-vinyl-knob ${highlighted ? 'ivm-vinyl-knob--found' : ''}`}
      style={{
        transform: `rotate(${angle.toFixed(1)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`,
      }}
    >
      <div className="ivm-vinyl-ring ivm-vinyl-ring--outer" />
      <div className="ivm-vinyl-ring ivm-vinyl-ring--mid" />
      <div className="ivm-vinyl-label">
        <span className="ivm-vinyl-hole" />
      </div>
    </div>
  )
}

export function InfiniteVolumeOfMisery({
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
  onEscapeStateChange,
  onStatusNotice,
}) {
  const [knobState, setKnobState] = useState(VOLUME_STATES.ATTACHED)
  const [knobRatio, setKnobRatio] = useState(() => 1 - clamp(volume, 0, 1))
  const [dodgeCount, setDodgeCount] = useState(0)
  const [completedDrags, setCompletedDrags] = useState(0)
  const [directionReversed, setDirectionReversed] = useState(false)
  const [isNearDropZone, setIsNearDropZone] = useState(false)
  const [isInSnapZone, setIsInSnapZone] = useState(false)
  const [findHighlight, setFindHighlight] = useState(false)
  const [sarcasticMsg, setSarcasticMsg] = useState(
    'Drag sideways to adjust. Do NOT pull vertically.'
  )
  const [knobVisual, setKnobVisual] = useState({
    x: 200,
    y: 200,
    angle: 0,
    scaleX: 1,
    scaleY: 1,
  })
  const [trail, setTrail] = useState([])

  const panelRef = useRef(null)
  const trackRef = useRef(null)
  const rafRef = useRef(null)
  const findTimerRef = useRef(null)
  const knobStateRef = useRef(knobState)
  const directionReversedRef = useRef(directionReversed)
  const volumeRef = useRef(volume)
  const knobRatioRef = useRef(knobRatio)

  // Drag & chase tracking refs
  const activePointerIdRef = useRef(null)
  const lastPointerRef = useRef({ x: 0, y: 0 })
  const pointerHistoryRef = useRef([]) // [{ x, y, t }]
  const dragMovedRef = useRef(false)
  const chasePointerRef = useRef({ x: -9999, y: -9999, active: false })
  const failedCatchesRef = useRef(0)

  // Physics simulation ref (mutated inside rAF, synced cleanly)
  const physicsRef = useRef({
    x: 200,
    y: 200,
    vx: 260,
    vy: -420,
    angle: 0,
    angularVel: 240,
    scaleX: 1,
    scaleY: 1,
    lastTime: 0,
    bounceTick: 0,
    trailAcc: 0,
    trailItems: [],
  })

  useEffect(() => {
    knobStateRef.current = knobState
  }, [knobState])

  useEffect(() => {
    directionReversedRef.current = directionReversed
  }, [directionReversed])

  useEffect(() => {
    volumeRef.current = volume
  }, [volume])

  useEffect(() => {
    knobRatioRef.current = knobRatio
  }, [knobRatio])

  const isEscaped = knobState !== VOLUME_STATES.ATTACHED

  useEffect(() => {
    onEscapeStateChange?.(isEscaped, knobState)
  }, [isEscaped, knobState, onEscapeStateChange])

  // Cycle random sarcastic messages while the knob is bouncing
  useEffect(() => {
    if (knobState !== VOLUME_STATES.BOUNCING) return undefined
    let idx = 0
    const timer = setInterval(() => {
      idx = (idx + 1 + Math.floor(Math.random() * 2)) % BOUNCING_MESSAGES.length
      setSarcasticMsg(BOUNCING_MESSAGES[idx])
    }, 2600)
    return () => clearInterval(timer)
  }, [knobState])

  // Keep knob inside visible viewport on window resize
  useEffect(() => {
    const handleResize = () => {
      const { minX, maxX, minY, maxY } = getViewportBounds()
      const phys = physicsRef.current
      phys.x = clamp(phys.x, minX, maxX)
      phys.y = clamp(phys.y, minY, maxY)
      setKnobVisual((prev) => ({
        ...prev,
        x: clamp(prev.x, minX, maxX),
        y: clamp(prev.y, minY, maxY),
      }))
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Cleanup timers and animation frames on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      if (findTimerRef.current) {
        clearTimeout(findTimerRef.current)
        findTimerRef.current = null
      }
    }
  }, [])

  // Track cursor chase position and missed catch clicks while BOUNCING
  useEffect(() => {
    if (knobState !== VOLUME_STATES.BOUNCING) {
      chasePointerRef.current.active = false
      return undefined
    }

    const handleWindowPointerMove = (event) => {
      chasePointerRef.current = {
        x: event.clientX,
        y: event.clientY,
        active: true,
      }
    }

    const handleWindowPointerDown = (event) => {
      chasePointerRef.current = {
        x: event.clientX,
        y: event.clientY,
        active: true,
      }

      // Ignore clicks on panel controls (Emergency Mute, Find My Knob)
      if (panelRef.current?.contains(event.target)) {
        return
      }

      // Missed catch attempt -> gradually reduce bouncing speed
      failedCatchesRef.current += 1
      const phys = physicsRef.current
      phys.vx *= 0.9
      phys.vy *= 0.9

      const knobCenterX = phys.x + HITBOX_SIZE / 2
      const knobCenterY = phys.y + HITBOX_SIZE / 2
      const missDist = Math.hypot(event.clientX - knobCenterX, event.clientY - knobCenterY)
      if (missDist <= 140) {
        const msg = 'MISSED! Slowing down slightly out of pity...'
        setSarcasticMsg(msg)
        onStatusNotice?.(msg)
      }
    }

    window.addEventListener('pointermove', handleWindowPointerMove)
    window.addEventListener('pointerdown', handleWindowPointerDown)
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove)
      window.removeEventListener('pointerdown', handleWindowPointerDown)
    }
  }, [knobState, onStatusNotice])

  // Bouncing physics loop via requestAnimationFrame
  useEffect(() => {
    if (knobState !== VOLUME_STATES.BOUNCING) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      return undefined
    }

    physicsRef.current.lastTime = performance.now()

    const step = (now) => {
      if (knobStateRef.current !== VOLUME_STATES.BOUNCING) return

      const phys = physicsRef.current
      const dt = Math.min((now - phys.lastTime) / 1000, 0.032)
      phys.lastTime = now

      if (dt > 0) {
        const { minX, maxX, minY, maxY } = getViewportBounds()
        const fatigue = Math.max(0.35, 1 - failedCatchesRef.current * 0.09)
        const effectiveMaxSpeed = MAX_SPEED * fatigue
        const effectiveMinSpeed = Math.max(135, MIN_BOUNCE_SPEED * fatigue)

        // Gravity + position integration
        phys.vy += GRAVITY * dt
        phys.x += phys.vx * dt
        phys.y += phys.vy * dt
        phys.angle = (phys.angle + phys.angularVel * dt) % 360

        // Recover squash-and-stretch smoothly back toward (1, 1)
        const recover = Math.min(1, dt * 11)
        phys.scaleX += (1 - phys.scaleX) * recover
        phys.scaleY += (1 - phys.scaleY) * recover

        let bounced = false

        // Horizontal viewport collisions (40px visible knob flush with viewport edges)
        if (phys.x <= minX) {
          phys.x = minX
          phys.vx = Math.abs(phys.vx) * 0.96
          phys.scaleX = 0.72
          phys.scaleY = 1.28
          bounced = true
        } else if (phys.x >= maxX) {
          phys.x = maxX
          phys.vx = -Math.abs(phys.vx) * 0.96
          phys.scaleX = 0.72
          phys.scaleY = 1.28
          bounced = true
        }

        // Vertical viewport collisions
        if (phys.y <= minY) {
          phys.y = minY
          phys.vy = Math.abs(phys.vy) * 0.92
          phys.scaleX = 1.26
          phys.scaleY = 0.74
          bounced = true
        } else if (phys.y >= maxY) {
          phys.y = maxY
          // Controlled energy replenishment scaled by failed catch fatigue
          const bouncedUp = Math.max(
            Math.abs(phys.vy) * 0.9,
            (MIN_BOUNCE_SPEED + 150) * fatigue
          )
          phys.vy = -bouncedUp
          phys.scaleX = 1.32
          phys.scaleY = 0.68
          bounced = true
        }

        // Occasional horizontal direction nudge
        if (bounced) {
          phys.bounceTick += 1
          if (phys.bounceTick % 3 === 0) {
            const nudge = (Math.random() - 0.5) * 240 * fatigue
            phys.vx += nudge
            if (phys.bounceTick % 6 === 0) {
              phys.vx = -phys.vx * 0.9
            }
          }
          phys.angularVel =
            (phys.vx >= 0 ? 1 : -1) * clamp(Math.abs(phys.vx) * 1.15, 130, 520)
        }

        // Cursor chase assist: slightly reduce velocity when cursor is within 60px
        const knobCenterX = phys.x + HITBOX_SIZE / 2
        const knobCenterY = phys.y + HITBOX_SIZE / 2
        const chase = chasePointerRef.current
        const inChaseRadius =
          chase.active &&
          Math.hypot(chase.x - knobCenterX, chase.y - knobCenterY) <= CURSOR_SLOW_RADIUS

        if (inChaseRadius) {
          const chaseDamp = Math.pow(0.24, dt)
          phys.vx *= chaseDamp
          phys.vy *= chaseDamp
        }

        const minAllowedSpeed = inChaseRadius ? effectiveMinSpeed * 0.55 : effectiveMinSpeed
        const speed = Math.hypot(phys.vx, phys.vy)
        if (speed < minAllowedSpeed) {
          const factor = minAllowedSpeed / Math.max(1, speed)
          phys.vx *= factor
          phys.vy *= factor
        } else if (speed > effectiveMaxSpeed) {
          const factor = effectiveMaxSpeed / speed
          phys.vx *= factor
          phys.vy *= factor
        }

        // Colourful motion trail with small musical notes
        phys.trailAcc += dt
        if (phys.trailAcc >= 0.042) {
          phys.trailAcc = 0
          const idx = phys.bounceTick + phys.trailItems.length
          phys.trailItems = [
            {
              id: `${now}-${idx}`,
              x: knobCenterX,
              y: knobCenterY,
              note: TRAIL_NOTES[idx % TRAIL_NOTES.length],
              color: TRAIL_COLORS[idx % TRAIL_COLORS.length],
            },
            ...phys.trailItems.slice(0, 9),
          ]
          setTrail(phys.trailItems)
        }

        setKnobVisual({
          x: phys.x,
          y: phys.y,
          angle: phys.angle,
          scaleX: phys.scaleX,
          scaleY: phys.scaleY,
        })
      }

      rafRef.current = requestAnimationFrame(step)
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [knobState])

  const checkProximityToTrack = useCallback((centerX, centerY) => {
    const track = trackRef.current
    if (!track) return { near: false, insideDrop: false }
    const rect = track.getBoundingClientRect()

    const dxToRect = Math.max(rect.left - centerX, 0, centerX - rect.right)
    const dyToRect = Math.max(rect.top - centerY, 0, centerY - rect.bottom)
    const distanceToTrack = Math.hypot(dxToRect, dyToRect)

    return {
      near: distanceToTrack <= GLOW_ZONE_PAD,
      insideDrop: distanceToTrack <= RETURN_SNAP_DISTANCE,
      rect,
    }
  }, [])

  const recordPointerSample = (clientX, clientY) => {
    const now = performance.now()
    const samples = pointerHistoryRef.current
    samples.push({ x: clientX, y: clientY, t: now })
    // Retain ~110ms window for clean launch velocity
    while (samples.length > 2 && now - samples[0].t > 110) {
      samples.shift()
    }
  }

  const computeLaunchVelocity = () => {
    const samples = pointerHistoryRef.current
    if (samples.length < 2) {
      return { vx: (Math.random() > 0.5 ? 1 : -1) * 280, vy: -420 }
    }
    const first = samples[0]
    const last = samples[samples.length - 1]
    const dt = Math.max(0.016, (last.t - first.t) / 1000)
    let vx = (last.x - first.x) / dt
    let vy = (last.y - first.y) / dt

    const speed = Math.hypot(vx, vy)
    if (speed < 180) {
      // Energetic toss even on gentle release
      vx = (vx >= 0 ? 1 : -1) * Math.max(220, Math.abs(vx) * 2)
      vy = -Math.max(360, Math.abs(vy) * 2)
    } else if (speed > MAX_SPEED) {
      const scale = MAX_SPEED / speed
      vx *= scale
      vy *= scale
    }
    return { vx, vy }
  }

  const dodgeAttachedKnob = (clientX) => {
    const track = trackRef.current
    let nextRatio = clamp(knobRatioRef.current < 0.5 ? 0.78 : 0.22, 0.1, 0.9)
    if (track) {
      const rect = track.getBoundingClientRect()
      const cursorRatio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1)
      nextRatio =
        cursorRatio < 0.5
          ? clamp(cursorRatio + 0.41, 0.1, 0.9)
          : clamp(cursorRatio - 0.41, 0.1, 0.9)
    }

    const nextDodge = dodgeCount + 1
    setKnobRatio(nextRatio)
    setDodgeCount(nextDodge)
    const msg =
      nextDodge === 1
        ? 'TOO SLOW! Knob dodged! (1/2 escapes)'
        : 'DODGED AGAIN! Okay fine, grab it now! (2/2 escapes)'
    setSarcasticMsg(msg)
    onStatusNotice?.(msg)
  }

  const handleAttachedKnobPointerEnter = (event) => {
    if (knobStateRef.current !== VOLUME_STATES.ATTACHED) return
    if (event.pointerType !== 'mouse') return
    if (activePointerIdRef.current !== null) return
    if (dodgeCount >= 2) return
    dodgeAttachedKnob(event.clientX)
  }

  const capturePointer = (pointerId) => {
    try {
      panelRef.current?.setPointerCapture(pointerId)
    } catch {
      // Ignore synthetic/unsupported pointer capture errors
    }
  }

  const releaseCapturedPointer = (pointerId) => {
    try {
      if (panelRef.current?.hasPointerCapture(pointerId)) {
        panelRef.current.releasePointerCapture(pointerId)
      }
    } catch {
      // Ignore synthetic/unsupported pointer capture errors
    }
  }

  const handleAttachedKnobPointerDown = (event) => {
    if (knobStateRef.current !== VOLUME_STATES.ATTACHED) return
    event.preventDefault()
    event.stopPropagation()

    if (dodgeCount < 2) {
      dodgeAttachedKnob(event.clientX)
      return
    }

    activePointerIdRef.current = event.pointerId
    lastPointerRef.current = { x: event.clientX, y: event.clientY }
    pointerHistoryRef.current = [{ x: event.clientX, y: event.clientY, t: performance.now() }]
    dragMovedRef.current = false
    capturePointer(event.pointerId)
  }

  const handleAttachedKnobPointerMove = (event) => {
    if (activePointerIdRef.current !== event.pointerId) return
    const currentState = knobStateRef.current

    recordPointerSample(event.clientX, event.clientY)

    if (currentState === VOLUME_STATES.ATTACHED) {
      const track = trackRef.current
      if (!track) return
      const rect = track.getBoundingClientRect()

      // Use raw pointer X and Y coordinates before any constraints to detect 360-degree detachment
      const rawX = event.clientX
      const rawY = event.clientY
      const outsideTrack =
        rawX < rect.left - DETACH_TOLERANCE ||
        rawX > rect.right + DETACH_TOLERANCE ||
        rawY < rect.top - DETACH_TOLERANCE ||
        rawY > rect.bottom + DETACH_TOLERANCE

      if (outsideTrack) {
        const { minX, maxX, minY, maxY } = getViewportBounds()
        const x = clamp(rawX - HITBOX_SIZE / 2, minX, maxX)
        const y = clamp(rawY - HITBOX_SIZE / 2, minY, maxY)
        physicsRef.current.x = x
        physicsRef.current.y = y
        setKnobVisual((prev) => ({ ...prev, x, y, scaleX: 1, scaleY: 1 }))
        setKnobState(VOLUME_STATES.DETACHED_DRAGGING)
        setIsNearDropZone(true)
        setIsInSnapZone(false)
        setSarcasticMsg('VOLUME KNOB HAS ESCAPED!')
        onStatusNotice?.(
          'VOLUME KNOB HAS ESCAPED! Release outside to launch it, or drag it back into the track!'
        )
        lastPointerRef.current = { x: rawX, y: rawY }
        return
      }

      // Relative pointer movement + nonlinear sensitivity (no horizontal clamping or wraparound)
      const dx = rawX - lastPointerRef.current.x
      lastPointerRef.current = { x: rawX, y: rawY }

      if (Math.abs(dx) > 0.25) {
        dragMovedRef.current = true
        const trackWidth = Math.max(120, rect.width)
        const sign = directionReversedRef.current ? -1 : 1
        // Default: dragging right (dx > 0) decreases volume, dragging left increases volume
        const nonlinearPx = Math.sign(dx) * Math.pow(Math.abs(dx), 1.32)
        const volumeDelta = (-nonlinearPx / (trackWidth * 1.45)) * sign
        const nextVol = clamp(volumeRef.current + volumeDelta, 0, 1)
        onVolumeChange(nextVol)

        // Allow visual knob to move past track edges without clamping or wraparound
        const ratioDelta = dx / trackWidth
        setKnobRatio((prev) => prev + ratioDelta)
      }
      return
    }

    if (
      currentState === VOLUME_STATES.DETACHED_DRAGGING ||
      currentState === VOLUME_STATES.CAUGHT
    ) {
      const { minX, maxX, minY, maxY } = getViewportBounds()
      const x = clamp(event.clientX - HITBOX_SIZE / 2, minX, maxX)
      const y = clamp(event.clientY - HITBOX_SIZE / 2, minY, maxY)
      const dx = event.clientX - lastPointerRef.current.x
      lastPointerRef.current = { x: event.clientX, y: event.clientY }
      physicsRef.current.x = x
      physicsRef.current.y = y
      setKnobVisual((prev) => ({
        ...prev,
        x,
        y,
        angle: (prev.angle + dx * 2) % 360,
        scaleX: 1,
        scaleY: 1,
      }))

      const { near, insideDrop } = checkProximityToTrack(
        x + HITBOX_SIZE / 2,
        y + HITBOX_SIZE / 2
      )
      setIsNearDropZone(near)
      setIsInSnapZone(insideDrop)
    }
  }

  const releaseDetachedOrCaught = (centerX, centerY) => {
    const { insideDrop, rect } = checkProximityToTrack(centerX, centerY)

    if (insideDrop && rect) {
      const nextRatio = clamp((centerX - rect.left) / Math.max(1, rect.width), 0.05, 0.95)
      setKnobRatio(nextRatio)
      setKnobState(VOLUME_STATES.ATTACHED)
      setIsNearDropZone(false)
      setIsInSnapZone(false)
      setFindHighlight(false)
      setTrail([])
      physicsRef.current.trailItems = []
      failedCatchesRef.current = 0
      setDodgeCount(0)
      const successMsg = 'Congratulations! You have successfully completed a basic task.'
      setSarcasticMsg(successMsg)
      onStatusNotice?.(successMsg)
      return
    }

    // Unsuccessful return -> gradually reduce bouncing speed
    if (knobStateRef.current === VOLUME_STATES.CAUGHT) {
      failedCatchesRef.current += 1
    }

    // Launch into BOUNCING state using last drag direction & velocity
    const { vx, vy } = computeLaunchVelocity()
    const fatigue = Math.max(0.35, 1 - failedCatchesRef.current * 0.09)
    const phys = physicsRef.current
    phys.vx = vx * fatigue
    phys.vy = vy * fatigue
    phys.angularVel = (phys.vx >= 0 ? 1 : -1) * clamp(Math.abs(phys.vx) * 1.1, 140, 480)
    phys.lastTime = performance.now()
    setIsNearDropZone(false)
    setIsInSnapZone(false)
    setKnobState(VOLUME_STATES.BOUNCING)
    const msg = BOUNCING_MESSAGES[Math.floor(Math.random() * BOUNCING_MESSAGES.length)]
    setSarcasticMsg(msg)
    onStatusNotice?.(`BOING!! ${msg}`)
  }

  const handlePanelPointerUp = (event) => {
    if (activePointerIdRef.current !== event.pointerId) return
    activePointerIdRef.current = null
    releaseCapturedPointer(event.pointerId)

    if (knobStateRef.current === VOLUME_STATES.ATTACHED) {
      if (dragMovedRef.current) {
        const nextCompleted = completedDrags + 1
        setCompletedDrags(nextCompleted)
        // Occasionally reverse adjustment direction between completed drags
        if (nextCompleted % 3 === 0) {
          const flipped = !directionReversedRef.current
          setDirectionReversed(flipped)
          const flipMsg = flipped
            ? 'SURPRISE: Left/Right volume directions just reversed!'
            : 'Directions un-reversed (for now).'
          setSarcasticMsg(flipMsg)
          onStatusNotice?.(flipMsg)
        }
      }
      return
    }

    if (
      knobStateRef.current === VOLUME_STATES.DETACHED_DRAGGING ||
      knobStateRef.current === VOLUME_STATES.CAUGHT
    ) {
      const phys = physicsRef.current
      releaseDetachedOrCaught(phys.x + HITBOX_SIZE / 2, phys.y + HITBOX_SIZE / 2)
    }
  }

  // Escaped / Bouncing / Caught Overlay Knob Handlers
  const handleFloatingKnobPointerDown = (event) => {
    event.preventDefault()
    event.stopPropagation()

    // Immediately stop physics simulation, capture pointer, and attach knob to cursor
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    knobStateRef.current = VOLUME_STATES.CAUGHT
    activePointerIdRef.current = event.pointerId
    lastPointerRef.current = { x: event.clientX, y: event.clientY }
    pointerHistoryRef.current = [{ x: event.clientX, y: event.clientY, t: performance.now() }]
    capturePointer(event.pointerId)

    const { minX, maxX, minY, maxY } = getViewportBounds()
    const x = clamp(event.clientX - HITBOX_SIZE / 2, minX, maxX)
    const y = clamp(event.clientY - HITBOX_SIZE / 2, minY, maxY)
    physicsRef.current.x = x
    physicsRef.current.y = y
    physicsRef.current.scaleX = 1
    physicsRef.current.scaleY = 1
    setKnobVisual((prev) => ({ ...prev, x, y, scaleX: 1, scaleY: 1 }))
    setTrail([])
    physicsRef.current.trailItems = []
    const { near, insideDrop } = checkProximityToTrack(
      x + HITBOX_SIZE / 2,
      y + HITBOX_SIZE / 2
    )
    setIsNearDropZone(near)
    setIsInSnapZone(insideDrop)
    setKnobState(VOLUME_STATES.CAUGHT)
    const caughtMsg = 'CAUGHT! NOW DON’T DROP IT.'
    setSarcasticMsg(caughtMsg)
    onStatusNotice?.(caughtMsg)
  }

  // Reversed +/- fractional buttons (+ decreases, - increases)
  const handleReversedFractionalStep = (buttonType) => {
    if (isEscaped) return
    const delta = buttonType === 'plus' ? -0.031415 : 0.027182
    const nextVol = clamp(volume + delta, 0, 1)
    onVolumeChange(nextVol)
    setKnobRatio((prev) => clamp(prev - delta, 0.04, 0.96))
    const msg =
      buttonType === 'plus'
        ? 'Pressed "+" — Volume DECREASED by 0.031415!'
        : 'Pressed "-" — Volume INCREASED by 0.027182!'
    setSarcasticMsg(msg)
    onStatusNotice?.(msg)
  }

  const handleFindMyKnob = () => {
    if (!isEscaped) return
    setFindHighlight(true)
    if (findTimerRef.current) {
      clearTimeout(findTimerRef.current)
    }
    findTimerRef.current = setTimeout(() => {
      setFindHighlight(false)
    }, 2400)
    onStatusNotice?.(
      `Knob spotted near (${Math.round(knobVisual.x)}, ${Math.round(knobVisual.y)})! Go catch it yourself!`
    )
  }

  return (
    <div
      ref={panelRef}
      className={`ivm-panel ${isEscaped ? 'ivm-panel--escaped' : ''}`}
      onPointerMove={handleAttachedKnobPointerMove}
      onPointerUp={handlePanelPointerUp}
      onPointerCancel={handlePanelPointerUp}
      onTouchStart={(e) => {
        if (activePointerIdRef.current !== null) e.stopPropagation()
      }}
      onTouchMove={(e) => {
        if (activePointerIdRef.current !== null) e.stopPropagation()
      }}
    >
      <div className="ivm-header-row">
        <span className="ivm-title">∞ THE INFINITE VOLUME OF MISERY ∞</span>
        <button
          type="button"
          className={`ivm-mute-btn ${isMuted ? 'ivm-mute-btn--active' : ''}`}
          onClick={onToggleMute}
          title="Emergency Mute (always works)"
        >
          {isMuted ? '🔇 UNMUTE' : '🚨 MUTE'}
        </button>
      </div>

      {/* Volume Readout with Six Decimal Places */}
      <div className="ivm-readout-row">
        <span className="ivm-vol-value">
          VOL: <strong>{volume.toFixed(6)}</strong>{' '}
          <small>({(volume * 100).toFixed(6)}%)</small>
        </span>
        {isMuted && <span className="ivm-muted-pill">MUTED</span>}
        {directionReversed && !isEscaped && (
          <span className="ivm-reversed-pill">INVERTED!</span>
        )}
      </div>

      {/* Warning Banners When Knob Has Escaped */}
      {isEscaped ? (
        <div className="ivm-escape-banner" role="alert">
          <strong>⚠ VOLUME KNOB HAS ESCAPED! ⚠</strong>
          <span>Catch your knob to adjust the volume.</span>
        </div>
      ) : (
        <div className="ivm-sarcastic-line">{sarcasticMsg}</div>
      )}

      {/* Boundaryless Rainbow Checkerboard Slider + Reversed Fractional Buttons */}
      <div className="ivm-controls-row">
        <button
          type="button"
          className="ivm-step-btn ivm-step-btn--minus"
          disabled={isEscaped}
          onClick={() => handleReversedFractionalStep('minus')}
          title="Minus button (actually increases volume by 0.027182)"
        >
          −
        </button>

        <span className="ivm-inf-label" aria-hidden="true">
          ∞
        </span>

        <div
          ref={trackRef}
          className={`ivm-track ${isEscaped ? 'ivm-track--empty' : ''} ${
            isNearDropZone ? 'ivm-track--glowing' : ''
          } ${isInSnapZone ? 'ivm-track--snap-ready' : ''}`}
          role="slider"
          aria-label="The Infinite Volume of Misery boundaryless slider"
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={Number(volume.toFixed(6))}
          aria-disabled={isEscaped}
        >
          <div className="ivm-track-bg" aria-hidden="true" />
          {knobState === VOLUME_STATES.ATTACHED && (
            <div
              role="button"
              tabIndex={0}
              aria-label="Volume knob vinyl record"
              className="ivm-attached-knob-wrap"
              style={{ left: `${knobRatio * 100}%` }}
              onPointerEnter={handleAttachedKnobPointerEnter}
              onPointerDown={handleAttachedKnobPointerDown}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
            >
              <VinylKnobGraphic angle={(1 - volume) * 360} />
            </div>
          )}
        </div>

        <span className="ivm-inf-label" aria-hidden="true">
          ∞
        </span>

        <button
          type="button"
          className="ivm-step-btn ivm-step-btn--plus"
          disabled={isEscaped}
          onClick={() => handleReversedFractionalStep('plus')}
          title="Plus button (actually decreases volume by 0.031415)"
        >
          +
        </button>

        {isEscaped && (
          <button
            type="button"
            className="ivm-find-btn"
            onClick={handleFindMyKnob}
            title="Highlight where the escaped knob is bouncing"
          >
            🔍 Find My Knob
          </button>
        )}
      </div>

      <div className="ivm-hint-row">
        {isEscaped ? (
          <span>{sarcasticMsg}</span>
        ) : (
          <span>
            {directionReversed
              ? '→ Louder | ← Quieter (Drag past ANY edge to escape!)'
              : '← Louder | → Quieter (Drag past ANY edge to escape!)'}
          </span>
        )}
      </div>

      {/* Fixed-Position Viewport Overlay for Escaped / Bouncing / Caught Knob & Trail */}
      {isEscaped && (
        <div className="ivm-viewport-overlay" aria-live="polite">
          {trail.map((pt, idx) => (
            <span
              key={pt.id}
              className="ivm-trail-note"
              style={{
                left: `${pt.x}px`,
                top: `${pt.y}px`,
                color: pt.color,
                opacity: Math.max(0.15, 1 - idx * 0.095),
                transform: `translate(-50%, -50%) scale(${Math.max(0.55, 1.15 - idx * 0.07)})`,
              }}
              aria-hidden="true"
            >
              {pt.note}
            </span>
          ))}

          {findHighlight && (
            <div
              className="ivm-find-beacon"
              style={{
                left: `${knobVisual.x + HITBOX_SIZE / 2}px`,
                top: `${knobVisual.y + HITBOX_SIZE / 2}px`,
              }}
              aria-hidden="true"
            >
              <span>HERE! CATCH IT!</span>
            </div>
          )}

          <div
            role="button"
            tabIndex={0}
            aria-label="Escaped bouncing volume knob — click and hold to catch"
            className={`ivm-floating-knob-wrap ${
              knobState === VOLUME_STATES.CAUGHT ? 'ivm-floating-knob-wrap--caught' : ''
            }`}
            style={{
              left: `${knobVisual.x}px`,
              top: `${knobVisual.y}px`,
            }}
            onPointerDown={handleFloatingKnobPointerDown}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
          >
            <VinylKnobGraphic
              angle={knobVisual.angle}
              scaleX={knobVisual.scaleX}
              scaleY={knobVisual.scaleY}
              highlighted={findHighlight}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default InfiniteVolumeOfMisery
