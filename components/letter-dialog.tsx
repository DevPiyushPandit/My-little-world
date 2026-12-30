'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Heart, Mail, X } from 'lucide-react'
import { LETTER } from '@/lib/garden-content'

type Props = {
  onClose: () => void
  onNext: () => void
}

export function LetterDialog({ onClose, onNext }: Props) {
  const [step, setStep] = useState<'intro' | 'letter'>('intro')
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
      aria-labelledby="letter-title"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close letter"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-ink/70 backdrop-blur-md"
      />

      <article className="animate-rise-in relative max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-card text-card-foreground shadow-[0_40px_100px_-30px_rgba(10,6,20,0.95)] ring-1 ring-white/55">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close letter"
          className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-white/85 text-ink shadow-sm ring-1 ring-border transition hover:bg-white"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        {step === 'intro' ? (
          <div className="relative px-6 pb-8 pt-10 text-center md:px-10 md:pb-10">
            <div className="relative mx-auto grid size-16 place-items-center">
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-soft-pulse rounded-full bg-rose-soft/35 blur-md"
              />
              <span className="relative grid size-14 place-items-center rounded-full bg-gradient-to-br from-coral to-rose text-primary-foreground shadow-[0_14px_30px_-10px_rgba(221,63,120,0.9)]">
                <Mail className="size-6" aria-hidden="true" />
              </span>
            </div>
            <p className="mx-auto mt-5 max-w-[86%] pr-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-rose">
              {LETTER.eyebrow}
            </p>
            <h2
              id="letter-title"
              className="mt-2 font-serif text-[30px] leading-[1.06] text-balance md:text-[40px]"
            >
              {LETTER.title}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink-text/80">
              {LETTER.intro}
            </p>
            <button
              ref={actionRef}
              type="button"
              onClick={() => setStep('letter')}
              className="mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-gradient-to-r from-coral to-rose px-7 py-3 text-sm font-semibold text-primary-foreground shadow-[0_14px_32px_-10px_rgba(221,63,120,0.9)] outline-offset-4 transition hover:brightness-105 active:scale-[0.98]"
            >
              {LETTER.button}
            </button>
          </div>
        ) : (
          <div className="relative px-6 pb-8 pt-9 md:px-10 md:pb-10 md:pt-11">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-rose">
              A letter <span className="text-mauve">·</span> from Piyush
            </p>
            <h2 id="letter-title" className="mt-2 font-serif text-[28px] leading-[1.1] text-balance md:text-[34px]">
              {LETTER.greeting}
            </h2>
            <div aria-hidden="true" className="mt-4 flex items-center gap-2 text-rose-soft">
              <span className="h-px w-8 bg-rose-soft/60" />
              <Heart className="size-3 fill-current" />
            </div>
            <div className="mt-4 space-y-3 font-serif text-[17px] leading-relaxed text-ink-text/90 md:text-[18px]">
              {LETTER.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </div>
            <p className="mt-5 font-serif text-[22px] leading-snug text-rose md:text-[25px]">
              {LETTER.question}
            </p>
            <p className="mt-4 font-serif text-2xl italic text-ink-text">{LETTER.signature}</p>

            <button
              ref={actionRef}
              type="button"
              onClick={onNext}
              className="mx-auto mt-7 flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-7 py-3 text-sm font-semibold text-foreground shadow-lg outline-offset-4 transition hover:bg-ink/85 active:scale-[0.98]"
            >
              {LETTER.nextLabel}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </article>
    </div>
  )
}
