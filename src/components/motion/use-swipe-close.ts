"use client"

import { useRef, type PointerEvent, type RefObject } from "react"
import { animate, useDragControls, useMotionValue, useReducedMotion, type PanInfo } from "motion/react"

const EASE = [0.2, 0.8, 0.2, 1] as const
// A drag past this distance (px) or this downward speed (px/s) closes the sheet.
const SWIPE_CLOSE_OFFSET = 100
const SWIPE_CLOSE_VELOCITY = 600

/**
 * Swipe-down-to-close for a bottom sheet on a native <dialog>. The inner panel is a motion.div
 * with drag="y", dragControls={drag}, dragListener={false}, style={{ y }} and onDragEnd={endDrag};
 * the handle calls startDrag on pointerdown. A swipe past the threshold slides the panel out and
 * closes the dialog with data-swiped set, so its CSS exit is skipped; call reset() before showModal().
 */
export function useSwipeClose(dialog: RefObject<HTMLDialogElement | null>) {
  const panel = useRef<HTMLDivElement>(null)
  const y = useMotionValue(0)
  const drag = useDragControls()
  const reduce = useReducedMotion()

  const reset = () => {
    const el = dialog.current
    el?.removeAttribute("data-swiped")
    y.set(0)
  }

  const startDrag = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") drag.start(e)
  }

  const endDrag = (_: unknown, info: PanInfo) => {
    const el = dialog.current
    if (!el) return
    if (info.offset.y > SWIPE_CLOSE_OFFSET || info.velocity.y > SWIPE_CLOSE_VELOCITY) {
      // The panel leaves by the swipe itself, so the dialog skips its CSS exit.
      const distance = panel.current?.offsetHeight ?? window.innerHeight
      animate(y, distance, { duration: reduce ? 0 : 0.2, ease: EASE }).then(() => {
        el.dataset.swiped = "true"
        el.close()
      })
    } else {
      animate(y, 0, { duration: reduce ? 0 : 0.25, ease: EASE })
    }
  }

  return { panel, y, drag, reset, startDrag, endDrag }
}
