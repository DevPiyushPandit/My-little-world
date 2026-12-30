'use client'

import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, Heart, X } from 'lucide-react'
import { MEMORIES, type Memory } from '@/lib/garden-content'

type Props = {
  memory: Memory
  onClose: () => void
  onPrev: () => void
  onNext: () => void
}

export function MemoryModal({ memory, onClose, onPrev, onNext }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const index = MEMORIES.findIndex((m) => m.id === memory.id)
  const position = index >= 0 ? index + 1 : 1

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') onPrev()
      else if (e.key === 'ArrowRight') onNext()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, onPrev, onNext])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="memory-title"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close memory"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-ink/68 backdrop-blur-md"
      />
      <article className="animate-rise-in relative max-h-[92svh] w-full max-w-3xl overflow-y-auto rounded-[28px] bg-card text-card-foreground shadow-[0_40px_90px_-30px_rgba(14,8,22,0.95)] ring-1 ring-white/50">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close memory"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-white/85 text-ink shadow-sm ring-1 ring-border transition hover:bg-white"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        <div className="grid md:grid-cols-[1.02fr_1fr]">
          <div className="relative flex items-center justify-center bg-secondary p-5 pb-5 pt-8 md:p-8">
            <figure
              key={memory.id}
              className="animate-rise-in relative w-full max-w-[270px] -rotate-1 bg-white p-3 pb-4 shadow-[0_18px_44px_-16px_rgba(58,39,51,0.55)]"
            >
              <span
                aria-hidden="true"
                className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 -rotate-2 rounded-sm bg-rose-soft/45"
              />
              <img
                src={memory.photo}
                alt={`${memory.title} — ${memory.spot}`}
                className="aspect-[4/5] w-full rounded-[2px] object-cover"
              />
              <figcaption className="mt-2.5 text-center font-serif text-base italic text-ink-text/70">
                {memory.date} · {memory.spot}
              </figcaption>
            </figure>
          </div>

          <div className="flex flex-col p-6 pt-6 md:p-8 md:pl-3">
            <p className="pr-10 text-[11px] font-semibold uppercase tracking-[0.18em] text-rose">
              Memory {position} of {MEMORIES.length}{' '}
              <span className="text-mauve">·</span> {memory.spot}
            </p>
            <h2
              id="memory-title"
              className="mt-2 font-serif text-[30px] leading-[1.06] text-balance md:text-4xl"
            >
              {memory.title}
            </h2>
            <div aria-hidden="true" className="mt-4 flex items-center gap-2 text-rose-soft">
              <span className="h-px w-8 bg-rose-soft/60" />
              <Heart className="size-3 fill-current" />
              <span className="h-px w-8 bg-rose-soft/60" />
            </div>
            <p className="mt-4 whitespace-pre-line font-serif text-[18px] leading-relaxed text-ink-text/90 md:text-[19px]">
              {memory.message}
            </p>
            <div className="mt-auto flex items-end justify-between gap-4 pt-6">
              <p className="font-serif text-xl italic text-ink-text">— {memory.from}</p>
              <p className="hidden text-[11px] text-mauve md:block">Esc to close · ← → to browse</p>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
              <button
                type="button"
                onClick={onPrev}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-white/70 px-4 py-2 text-[13px] font-medium text-ink-text transition hover:border-rose/45 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                onClick={onNext}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-white/70 px-4 py-2 text-[13px] font-medium text-ink-text transition hover:border-rose/45 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose"
              >
                Next
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>
  )
}
