'use client'

import { useEffect, useRef, useState } from 'react'
import { Heart, Sparkles, X } from 'lucide-react'
import { PROMISE } from '@/lib/garden-content'

export function PromiseDialog({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<'intro' | 'card'>('intro')
  const closeRef = useRef<HTMLButtonElement>(null)
  const actionRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    actionRef.current?.focus()
  }, [step])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promise-title"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close promise"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-ink/70 backdrop-blur-md"
      />

      <article className="animate-rise-in relative max-h-[92svh] w-full max-w-xl overflow-y-auto rounded-[28px] bg-card text-card-foreground shadow-[0_40px_100px_-30px_rgba(10,6,20,0.95)] ring-1 ring-white/55">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-rose-soft/25 to-transparent"
        />
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close promise"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-white/85 text-ink shadow-sm ring-1 ring-border transition hover:bg-white"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        {step === 'intro' ? (
          <div className="relative px-6 pb-8 pt-10 text-center md:px-10 md:pb-10">
            <p className="mx-auto max-w-[86%] pr-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-rose">
              {PROMISE.eyebrow}
            </p>
            <div aria-hidden="true" className="mt-4 flex items-center justify-center gap-2 text-rose-soft">
              <span className="h-px w-10 bg-rose-soft/50" />
              <Heart className="animate-heart-beat size-5 fill-current" />
              <span className="h-px w-10 bg-rose-soft/50" />
            </div>
            <h2
              id="promise-title"
              className="mt-4 font-serif text-[32px] leading-[1.06] text-balance md:text-[40px]"
            >
              {PROMISE.title}
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-ink-text/80">
              {PROMISE.intro}
            </p>
            <button
              ref={actionRef}
              type="button"
              onClick={() => setStep('card')}
              className="mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-gradient-to-r from-coral to-rose px-7 py-3 text-sm font-semibold text-primary-foreground shadow-[0_14px_32px_-10px_rgba(221,63,120,0.9)] outline-offset-4 transition hover:brightness-105 active:scale-[0.98]"
            >
              {PROMISE.button}
            </button>
          </div>
        ) : (
          <div className="relative px-6 pb-8 pt-10 md:px-10 md:pb-10">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-gradient-to-br from-coral to-rose text-primary-foreground shadow-[0_12px_28px_-10px_rgba(221,63,120,0.9)]">
              <Heart className="size-6 fill-current" aria-hidden="true" />
            </div>
            <h2
              id="promise-title"
              className="mt-4 text-center font-serif text-[30px] leading-[1.08] text-balance md:text-[38px]"
            >
              {PROMISE.cardTitle}
            </h2>
            <div aria-hidden="true" className="mx-auto mt-3 flex items-center justify-center gap-1.5 text-rose-soft">
              <Heart className="animate-heart-beat size-3.5 fill-current" />
              <Sparkles className="size-3.5" />
              <Heart className="animate-heart-beat size-3.5 fill-current [animation-delay:0.4s]" />
            </div>
            <div className="mt-5 space-y-3.5 font-serif text-[17px] leading-relaxed text-ink-text/90 md:text-[18px]">
              {PROMISE.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </div>
            <button
              ref={actionRef}
              type="button"
              onClick={onClose}
              className="mx-auto mt-7 flex min-h-12 items-center justify-center rounded-full bg-ink px-7 py-3 text-sm font-semibold text-foreground shadow-lg outline-offset-4 transition hover:bg-ink/85 active:scale-[0.98]"
            >
              {PROMISE.closeLabel}
            </button>
          </div>
        )}
      </article>
    </div>
  )
}
