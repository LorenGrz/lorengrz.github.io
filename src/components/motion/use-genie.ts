"use client"

import { useRef, type RefObject } from "react"

const DESKTOP = "(min-width: 1024px)"
const GENIE_IN_MS = 560
const GENIE_OUT_MS = 380

const matches = (query: string) => window.matchMedia(query).matches

/**
 * Genie keyframes between the element that opened the dialog and the open dialog: it leaves
 * that element narrow and tall, then widens into place with a small overshoot. Measured on
 * the untransformed dialog.
 */
function genieFrames(dialog: HTMLElement, origin: HTMLElement): Keyframe[] | null {
  const d = dialog.getBoundingClientRect()
  const o = origin.getBoundingClientRect()
  if (!d.width || !d.height || !o.width || !o.height) return null
  const dx = o.left + o.width / 2 - (d.left + d.width / 2)
  const dy = o.top + o.height / 2 - (d.top + d.height / 2)
  const sx = o.width / d.width
  const sy = o.height / d.height
  return [
    { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0 },
    { transform: `translate(${dx * 0.3}px, ${dy * 0.3}px) scale(${Math.max(sx, 0.4)}, 1.04)`, opacity: 1, offset: 0.45 },
    { transform: "none", opacity: 1 },
  ]
}

/**
 * Opens a native <dialog> with showModal() and, from lg, plays a genie out of the element it was
 * opened from; close() plays it back into that element before closing. Below lg, or with
 * prefers-reduced-motion, it opens and closes plainly and the dialog's CSS does the rest. While
 * the exit runs the dialog carries data-closing, so its backdrop can clear alongside it. The
 * dialog itself must carry no CSS transform transition from lg.
 */
export function useGenie(dialog: RefObject<HTMLDialogElement | null>) {
  const genie = useRef<Animation | null>(null)
  const origin = useRef<HTMLElement | null>(null)

  const animated = () => matches(DESKTOP) && !matches("(prefers-reduced-motion: reduce)")

  const open = (from: HTMLElement | null) => {
    const el = dialog.current
    if (!el) return
    genie.current?.cancel()
    el.removeAttribute("data-closing")
    origin.current = from
    el.showModal()
    const frames = animated() && from ? genieFrames(el, from) : null
    if (!frames) return
    frames[0].easing = "cubic-bezier(0.4, 0, 0.6, 1)"
    frames[1].easing = "cubic-bezier(0.25, 1.3, 0.5, 1)"
    genie.current = el.animate(frames, { duration: GENIE_IN_MS })
  }

  const close = () => {
    const el = dialog.current
    if (!el?.open || el.dataset.closing) return
    genie.current?.cancel()
    const frames = animated() && origin.current ? genieFrames(el, origin.current) : null
    if (!frames) {
      el.close()
      return
    }
    const [start, middle, end] = frames
    el.setAttribute("data-closing", "true")
    const out = el.animate(
      [
        { ...end, easing: "cubic-bezier(0.5, 0, 0.75, 0)" },
        { ...middle, offset: 0.55, easing: "cubic-bezier(0.4, 0, 1, 1)" },
        start,
      ],
      { duration: GENIE_OUT_MS, fill: "forwards" },
    )
    genie.current = out
    out.finished
      .then(() => {
        el.close()
        out.cancel()
      })
      // Cancelled by a reopen in the middle of the exit: that open already took over.
      .catch(() => {})
      .finally(() => el.removeAttribute("data-closing"))
  }

  return { open, close }
}
