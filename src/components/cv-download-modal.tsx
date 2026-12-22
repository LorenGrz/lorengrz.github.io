"use client"

import { useId, useRef, type PointerEvent } from "react"
import { motion } from "motion/react"
import { useSwipeClose } from "@/components/motion/use-swipe-close"

interface Props {
  variant?: "nav" | "hero"
}

const versions = [
  { code: "ES", label: "Español", file: "/Lorenzo-Graizzaro-CV-ES.pdf" },
  { code: "EN", label: "English", file: "/Lorenzo-Graizzaro-CV-EN.pdf" },
] as const

const DESKTOP = "(min-width: 1024px)"
const GENIE_IN_MS = 560
const GENIE_OUT_MS = 380

const matches = (query: string) => window.matchMedia(query).matches

/**
 * Genie keyframes between the trigger button and the open dialog: it leaves the button narrow
 * and tall, then widens into place with a small overshoot. Measured on the untransformed dialog.
 */
function genieFrames(dialog: HTMLElement, trigger: HTMLElement): Keyframe[] | null {
  const d = dialog.getBoundingClientRect()
  const t = trigger.getBoundingClientRect()
  if (!d.width || !d.height || !t.width || !t.height) return null
  const dx = t.left + t.width / 2 - (d.left + d.width / 2)
  const dy = t.top + t.height / 2 - (d.top + d.height / 2)
  const sx = t.width / d.width
  const sy = t.height / d.height
  return [
    { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0 },
    { transform: `translate(${dx * 0.3}px, ${dy * 0.3}px) scale(${Math.max(sx, 0.4)}, 1.04)`, opacity: 1, offset: 0.45 },
    { transform: "none", opacity: 1 },
  ]
}

/**
 * CV picker on a native <dialog>: showModal() gives the top layer, the focus trap, Escape and
 * focus return to the trigger. Below lg it is a bottom sheet that slides up (CSS, .cv-dialog)
 * and closes with a swipe down, like the project sheet. From lg it opens out of the button
 * that was clicked and goes back into it on close (genie, Web Animations); with
 * prefers-reduced-motion it just appears and disappears.
 */
export function CVDownloadModal({ variant = "hero" }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const genie = useRef<Animation | null>(null)
  const titleId = useId()
  const { panel, y, drag, reset, startDrag, endDrag } = useSwipeClose(dialog)

  const animated = () => matches(DESKTOP) && !matches("(prefers-reduced-motion: reduce)")

  const open = () => {
    const el = dialog.current
    if (!el) return
    genie.current?.cancel()
    delete el.dataset.closing
    reset()
    el.showModal()
    const frames = animated() && trigger.current ? genieFrames(el, trigger.current) : null
    if (!frames) return
    frames[0].easing = "cubic-bezier(0.4, 0, 0.6, 1)"
    frames[1].easing = "cubic-bezier(0.25, 1.3, 0.5, 1)"
    genie.current = el.animate(frames, { duration: GENIE_IN_MS })
  }

  const close = () => {
    const el = dialog.current
    if (!el?.open || el.dataset.closing) return
    genie.current?.cancel()
    const frames = animated() && trigger.current ? genieFrames(el, trigger.current) : null
    if (!frames) {
      el.close()
      return
    }
    const [start, middle, end] = frames
    el.dataset.closing = "true"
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
      .finally(() => delete el.dataset.closing)
  }

  // The whole panel is the drag handle below lg, except its buttons and links.
  const startSwipe = (e: PointerEvent<HTMLElement>) => {
    if (matches(DESKTOP) || (e.target instanceof Element && e.target.closest("a, button"))) return
    startDrag(e)
  }

  return (
    <>
      <button
        aria-haspopup="dialog"
        className={variant === "nav" ? "nav-cv-link cursor-pointer" : "button-secondary cursor-pointer"}
        onClick={open}
        ref={trigger}
        type="button"
      >
        <span className="material-symbols-outlined text-base leading-none">description</span>
        {variant === "nav" ? "CV" : "Ver CV"}
      </button>

      <dialog
        aria-labelledby={titleId}
        className="cv-dialog"
        // Escape plays the same exit as the close button.
        onCancel={(e) => {
          e.preventDefault()
          close()
        }}
        // A click on the backdrop lands on the <dialog> itself, never on its inner panel.
        onClick={(e) => e.target === e.currentTarget && close()}
        ref={dialog}
      >
        <motion.div
          className="cv-dialog-panel"
          drag="y"
          dragConstraints={{ top: 0 }}
          dragControls={drag}
          dragElastic={{ top: 0, bottom: 0 }}
          dragListener={false}
          dragMomentum={false}
          onDragEnd={endDrag}
          onPointerDown={startSwipe}
          ref={panel}
          style={{ y }}
        >
          <span aria-hidden className="cv-dialog-grip" />
          <div className="flex items-start gap-4">
            <span className="cv-dialog-icon" aria-hidden>
              <span className="material-symbols-outlined">description</span>
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-on-surface" id={titleId}>
                Curriculum
              </h2>
              <p className="mt-1 text-sm text-on-surface-variant">Elegí el idioma: lo abrís en una pestaña nueva o lo descargás.</p>
            </div>
            <button aria-label="Cerrar" className="cv-dialog-close" onClick={close} type="button">
              <span className="material-symbols-outlined text-xl leading-none">close</span>
            </button>
          </div>

          <ul className="mt-6 flex flex-col gap-2">
            {versions.map((v) => (
              <li className="cv-option" key={v.code}>
                <span className="cv-option-code">{v.code}</span>
                <span className="flex-1 font-semibold text-on-surface">{v.label}</span>
                <a
                  aria-label={`Abrir CV en ${v.label}`}
                  className="cv-action"
                  href={v.file}
                  onClick={close}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <span className="material-symbols-outlined text-lg leading-none">open_in_new</span>
                  <span className="hidden sm:inline">Abrir</span>
                </a>
                <a aria-label={`Descargar CV en ${v.label}`} className="cv-action cv-action-primary" download href={v.file} onClick={close}>
                  <span className="material-symbols-outlined text-lg leading-none">download</span>
                </a>
              </li>
            ))}
          </ul>
        </motion.div>
      </dialog>
    </>
  )
}
