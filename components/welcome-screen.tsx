'use client'

import { useState } from 'react'
import { Heart, Music2 } from 'lucide-react'
import { WELCOME } from '@/lib/garden-content'
import { cn } from '@/lib/utils'

const FIREFLIES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37 + 11) % 96,
  top: (i * 53 + 17) % 88,
  size: 3 + (i % 4) * 1.5,
  duration: 5 + (i % 6) * 1.1,
  delay: (i % 9) * 0.7,
}))

export function WelcomeScreen({ onEnter }: { onEnter: () => void }) {
  const [leaving, setLeaving] = useState(false)

  function stepIn() {
    if (leaving) return
    setLeaving(true)
    window.setTimeout(onEnter, 520)
  }

  return (
    <section
      aria-labelledby="welcome-title"
      className="relative h-svh w-full overflow-hidden bg-ink text-foreground"
    >
      <img
        src="/images/welcome-garden.png"
        alt="A twilight garden with a winding stone path, glowing lanterns and a great lit tree in the distance"
        className={cn(
          'welcome-zoom absolute inset-0 h-full w-full object-cover object-[50%_58%] transition-transform duration-[2600ms] ease-out',
          leaving && 'scale-[1.22]',
        )}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/10 to-ink/85"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,transparent_18%,rgba(16,9,28,0.55)_100%)]"
      />

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {FIREFLIES.map((f, i) => (
          <span
            key={i}
            className="firefly absolute rounded-full bg-[#ffe9a8] shadow-[0_0_10px_4px_rgba(255,209,120,0.55)]"
            style={{
              left: `${f.left}%`,
              top: `${f.top}%`,
              width: f.size,
              height: f.size,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-5 pb-10 pt-14 text-center">
        <div
          className={cn(
            'flex w-full max-w-md flex-col items-center transition-all duration-500 ease-out',
            leaving ? 'translate-y-2 opacity-0' : 'opacity-100',
          )}
        >
          <p className="inline-flex items-center gap-1.5 rounded-full bg-ink/45 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-foreground/85 ring-1 ring-white/15 backdrop-blur-md">
            <Heart className="size-3 fill-rose-soft text-rose-soft" aria-hidden="true" />
            {WELCOME.subtitle}
          </p>

          <h1
            id="welcome-title"
            className="mt-4 font-serif text-[2.65rem] leading-[1.02] text-foreground text-balance drop-shadow-[0_4px_24px_rgba(12,6,24,0.85)] sm:text-6xl"
          >
            {WELCOME.title}
          </h1>

          <p className="mt-4 max-w-[19rem] font-serif text-[17px] italic leading-relaxed text-foreground/90 text-pretty drop-shadow-[0_2px_12px_rgba(12,6,24,0.9)] sm:max-w-sm sm:text-xl">
            &ldquo;{WELCOME.quote}&rdquo;
          </p>

          <button
            type="button"
            onClick={stepIn}
            className="group mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-coral to-rose px-7 py-3.5 text-[15px] font-semibold text-primary-foreground shadow-[0_16px_40px_-10px_rgba(221,63,120,0.9)] ring-1 ring-white/30 transition hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-soft"
          >
            {WELCOME.button}
            <Heart className="size-4 fill-current" aria-hidden="true" />
          </button>

          <p className="mt-5 inline-flex items-center gap-1.5 text-[11px] text-foreground/70">
            <Music2 className="size-3.5" aria-hidden="true" />
            {WELCOME.note}
          </p>
        </div>
      </div>
    </section>
  )
}
