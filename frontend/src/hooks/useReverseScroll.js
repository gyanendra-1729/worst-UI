import { useEffect } from 'react'

const LINE_HEIGHT_PX = 20
const KEY_SCROLL_STEP_PX = 56
const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT'])
const SPACE_ACTIVATED_TAGS = new Set(['BUTTON', 'A', 'SUMMARY'])

function normalizeWheelDelta(delta, deltaMode, pageSpan) {
  if (deltaMode === WheelEvent.DOM_DELTA_LINE) {
    return delta * LINE_HEIGHT_PX
  }
  if (deltaMode === WheelEvent.DOM_DELTA_PAGE) {
    return delta * pageSpan
  }
  return delta
}

function canScrollInDirection(el, dx, dy) {
  const style = window.getComputedStyle(el)
  const canScrollY =
    (style.overflowY === 'auto' ||
      style.overflowY === 'scroll' ||
      style.overflowY === 'overlay') &&
    el.scrollHeight > el.clientHeight
  const canScrollX =
    (style.overflowX === 'auto' ||
      style.overflowX === 'scroll' ||
      style.overflowX === 'overlay') &&
    el.scrollWidth > el.clientWidth

  if (
    canScrollY &&
    ((dy < 0 && el.scrollTop > 0) ||
      (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1))
  ) {
    return true
  }

  if (
    canScrollX &&
    ((dx < 0 && el.scrollLeft > 0) ||
      (dx > 0 && el.scrollLeft + el.clientWidth < el.scrollWidth - 1))
  ) {
    return true
  }

  return false
}

function scrollByDelta(target, dx, dy) {
  let node = target instanceof Element ? target : null
  const root = document.scrollingElement || document.documentElement

  while (node && node !== root && node !== document.body) {
    if (canScrollInDirection(node, dx, dy)) {
      node.scrollBy({ left: dx, top: dy, behavior: 'auto' })
      return
    }
    node = node.parentElement
  }

  window.scrollBy({ left: dx, top: dy, behavior: 'auto' })
}

function isEditableElement(el) {
  if (!(el instanceof Element)) return false
  if (EDITABLE_TAGS.has(el.tagName)) return true
  return Boolean(el.isContentEditable)
}

/**
 * Reverses vertical and horizontal scrolling across the entire website
 * for mouse wheels, trackpads, touch gestures, and keyboard scroll keys.
 */
export function useReverseScroll() {
  useEffect(() => {
    let lastTouch = null

    const handleWheel = (event) => {
      // Preserve browser pinch-zoom and Ctrl/Meta+wheel zoom shortcuts
      if (event.ctrlKey || event.metaKey) return

      const dx = normalizeWheelDelta(
        event.deltaX,
        event.deltaMode,
        window.innerWidth
      )
      const dy = normalizeWheelDelta(
        event.deltaY,
        event.deltaMode,
        window.innerHeight
      )

      if (dx === 0 && dy === 0) return

      event.preventDefault()
      scrollByDelta(event.target, -dx, -dy)
    }

    const handleTouchStart = (event) => {
      if (event.touches.length !== 1) {
        lastTouch = null
        return
      }
      const touch = event.touches[0]
      lastTouch = {
        x: touch.clientX,
        y: touch.clientY,
        target: event.target,
      }
    }

    const handleTouchMove = (event) => {
      if (!lastTouch || event.touches.length !== 1) {
        lastTouch = null
        return
      }

      const touch = event.touches[0]
      const dx = touch.clientX - lastTouch.x
      const dy = touch.clientY - lastTouch.y

      lastTouch = {
        x: touch.clientX,
        y: touch.clientY,
        target: lastTouch.target,
      }

      if (dx === 0 && dy === 0) return

      event.preventDefault()
      // Normal touch pan scrolls by (-dx, -dy); passing (+dx, +dy) reverses it
      scrollByDelta(lastTouch.target, dx, dy)
    }

    const clearTouch = () => {
      lastTouch = null
    }

    const handleKeyDown = (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) {
        return
      }
      if (isEditableElement(event.target) || isEditableElement(document.activeElement)) {
        return
      }

      const pageStep = Math.max(120, Math.round(window.innerHeight * 0.85))
      const root = document.scrollingElement || document.documentElement

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault()
          scrollByDelta(event.target, 0, -KEY_SCROLL_STEP_PX)
          break
        case 'ArrowUp':
          event.preventDefault()
          scrollByDelta(event.target, 0, KEY_SCROLL_STEP_PX)
          break
        case 'PageDown':
          event.preventDefault()
          scrollByDelta(event.target, 0, -pageStep)
          break
        case 'PageUp':
          event.preventDefault()
          scrollByDelta(event.target, 0, pageStep)
          break
        case 'Home':
          event.preventDefault()
          window.scrollTo({ top: root.scrollHeight, behavior: 'auto' })
          break
        case 'End':
          event.preventDefault()
          window.scrollTo({ top: 0, behavior: 'auto' })
          break
        case ' ': {
          const active = document.activeElement
          if (
            active instanceof Element &&
            (SPACE_ACTIVATED_TAGS.has(active.tagName) ||
              active.getAttribute('role') === 'button')
          ) {
            return
          }
          event.preventDefault()
          scrollByDelta(event.target, 0, event.shiftKey ? pageStep : -pageStep)
          break
        }
        default:
          break
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: false })
    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: false })
    window.addEventListener('touchend', clearTouch, { passive: true })
    window.addEventListener('touchcancel', clearTouch, { passive: true })
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', clearTouch)
      window.removeEventListener('touchcancel', clearTouch)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])
}
