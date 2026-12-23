"use client"

import { useEffect, useId, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { motion, MotionConfig, useReducedMotion } from "motion/react"
import type { Project } from "@/lib/projects/project"
import { ProjectLinks, ProjectVisual, StackChips, StatusPill } from "@/components/project-parts"
import { useGenie } from "@/components/motion/use-genie"
import { useSwipeClose } from "@/components/motion/use-swipe-close"

const EASE = [0.2, 0.8, 0.2, 1] as const

const year = (project: Project) => new Date(project.createdAt).getUTCFullYear()

/**
 * "Otros proyectos" as an index list. From lg up, a fixed panel beside the list shows the
 * picture of the row under the pointer or keyboard focus (CSS crossfade on data-active),
 * and that row reveals its links and note. Below lg, rows carry a thumbnail and a tap
 * opens a bottom sheet on a native <dialog> (showModal(): focus trap, Escape, focus return,
 * top layer); it also closes by swiping down, tapping the backdrop or the close button.
 * From lg a click opens the same sheet as a centred panel out of the row (genie, useGenie).
 * The static HTML ships no inline opacity: without JS every row shows its links (globals.css).
 */
export function ProjectIndex({ projects }: { projects: readonly Project[] }) {
  const [active, setActive] = useState(0)
  const [sheetIndex, setSheetIndex] = useState(0)
  const sheet = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const { panel, y, drag, reset, startDrag, endDrag } = useSwipeClose(sheet)
  const genie = useGenie(sheet)
  const reduce = useReducedMotion()
  const list = useRef<HTMLUListElement>(null)
  const [bar, setBar] = useState<{ top: number; height: number } | null>(null)

  // One highlight layer behind the whole list follows the active row. A layer inside each row
  // would paint over the row above it while it slides, making that row's chips flicker.
  useEffect(() => {
    const ul = list.current
    if (!ul) return
    // ResizeObserver also fires once on observe, which gives the first measure.
    const observer = new ResizeObserver(() => {
      const row = ul.children[active]
      if (row instanceof HTMLElement) setBar({ top: row.offsetTop, height: row.offsetHeight })
    })
    observer.observe(ul)
    return () => observer.disconnect()
  }, [active])

  // From lg the sheet opens out of the clicked row and goes back into it on close (genie).
  const openSheet = (i: number, row: HTMLElement | null) => {
    // Render the chosen project before the dialog shows, so the old one never flashes.
    flushSync(() => setSheetIndex(i))
    reset()
    genie.open(row)
  }

  const closeSheet = genie.close

  const current = projects[sheetIndex]

  return (
    <MotionConfig reducedMotion="user">
      <div className="pindex">
        <div className="pindex-rows">
        {bar ? (
          <motion.span
            animate={{ y: bar.top, height: bar.height }}
            aria-hidden
            className="pindex-indicator"
            initial={false}
            transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
          />
        ) : null}
        <ul className="pindex-list" ref={list}>
          {projects.map((project, i) => (
            <li
              className="pindex-row"
              data-active={active === i}
              key={project.id}
              onFocus={() => setActive(i)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            >
              <div aria-hidden className="pindex-thumb">
                <ProjectVisual project={project} sizes="96px" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <h4 className="min-w-0 flex-1 text-lg font-semibold leading-7 lg:text-xl">
                    <button aria-haspopup="dialog" className="pindex-trigger" onClick={(e) => openSheet(i, e.currentTarget.closest("li"))} type="button">
                      {project.title}
                    </button>
                  </h4>
                  {project.status === "in_progress" ? <StatusPill className="shrink-0 px-2" status={project.status} /> : null}
                  <span className="pindex-year">{year(project)}</span>
                </div>
                <p className="pindex-summary">{project.summary}</p>
                <div className="pindex-meta">
                  <div className="pindex-chips">
                    <StackChips chipClassName="bg-surface-variant px-2" stack={project.stack.slice(0, 3)} />
                  </div>
                  <div className="pindex-links">
                    <ProjectLinks project={project} />
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
        </div>

        <div aria-hidden className="pindex-preview">
          <div className="pindex-frame">
            {projects.map((project, i) => (
              <div className="pindex-frame-item" data-active={active === i} key={project.id}>
                <ProjectVisual project={project} sizes="(min-width: 1024px) 460px, 1px" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <dialog
        aria-labelledby={titleId}
        className="project-sheet"
        // Escape plays the same exit as the close button.
        onCancel={(e) => {
          e.preventDefault()
          closeSheet()
        }}
        // A click on the backdrop lands on the <dialog> itself, never on its inner panel.
        onClick={(e) => e.target === e.currentTarget && closeSheet()}
        ref={sheet}
      >
        {current ? (
          <motion.div
            className="project-sheet-panel"
            drag="y"
            dragConstraints={{ top: 0 }}
            dragControls={drag}
            dragElastic={{ top: 0, bottom: 0 }}
            dragListener={false}
            dragMomentum={false}
            onDragEnd={endDrag}
            ref={panel}
            style={{ y }}
          >
            <div className="project-sheet-handle" onPointerDown={startDrag}>
              <span aria-hidden className="project-sheet-grip" />
              <div className="relative aspect-[16/10] overflow-hidden bg-surface-variant">
                <ProjectVisual project={current} sizes="(min-width: 1024px) 640px, 100vw" />
              </div>
            </div>
            <div className="flex flex-col gap-4 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-2xl font-semibold tracking-tight" id={titleId}>
                    {current.title}
                  </h3>
                  <p className="mt-1 font-mono text-xs text-on-surface-variant">{year(current)}</p>
                </div>
                {current.status === "in_progress" ? <StatusPill className="mt-1 shrink-0 px-2.5" status={current.status} /> : null}
                <button aria-label="Cerrar" className="project-sheet-close" onClick={closeSheet} type="button">
                  <span className="material-symbols-outlined text-xl leading-none">close</span>
                </button>
              </div>
              <p className="text-sm leading-6 text-on-surface-variant sm:text-base sm:leading-7">{current.summary}</p>
              <div className="flex flex-wrap gap-2">
                <StackChips chipClassName="bg-surface-variant px-2.5" stack={current.stack} />
              </div>
              {current.repositoryNote ? (
                <p className="text-xs leading-5 text-on-surface-variant">{current.repositoryNote}</p>
              ) : null}
              <div className="flex flex-wrap gap-x-6 gap-y-1">
                <ProjectLinks project={current} />
              </div>
            </div>
          </motion.div>
        ) : null}
      </dialog>
    </MotionConfig>
  )
}
