'use client'

import { Heart } from 'lucide-react'
import { GARDEN } from '@/lib/garden-content'
import { cn } from '@/lib/utils'

const PETALS = [
  { left: 6, size: 13, duration: 9, delay: 0, drift: 60, spin: 460 },
  { left: 14, size: 10, duration: 11, delay: 2.2, drift: -40, spin: 520 },
  { left: 23, size: 16, duration: 8.5, delay: 1.1, drift: 70, spin: 400 },
  { left: 33, size: 9, duration: 12, delay: 3.4, drift: -55, spin: 560 },
  { left: 42, size: 12, duration: 10, delay: 0.6, drift: 50, spin: 480 },
  { left: 52, size: 15, duration: 9.2, delay: 2.8, drift: -70, spin: 440 },
  { left: 61, size: 10, duration: 11.5, delay: 1.6, drift: 45, spin: 540 },
  { left: 70, size: 14, duration: 8.8, delay: 0.2, drift: -60, spin: 420 },
  { left: 78, size: 11, duration: 10.6, delay: 3.1, drift: 65, spin: 500 },
  { left: 86, size: 16, duration: 9.6, delay: 1.9, drift: -50, spin: 460 },
  { left: 93, size: 12, duration: 11.2, delay: 0.9, drift: 55, spin: 520 },
  { left: 48, size: 9, duration: 12.4, delay: 4.1, drift: 40, spin: 580 },
  { left: 28, size: 11, duration: 10.2, delay: 4.6, drift: -45, spin: 500 },
  { left: 66, size: 10, duration: 11.8, delay: 5.2, drift: 60, spin: 470 },
]

export function LoadingScreen({ fading }: { fading: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'absolute inset-0 z-50 overflow-hidden bg-ink transition-opacity duration-700 ease-out',
        fading ? 'pointer-events-none opacity-0' : 'opacity-100',
      )}
    >
      {PETALS.map((petal, index) => (
        <span
          key={index}
          aria-hidden="true"
          className="petal"
          style={
            {
              left: `${petal.left}%`,
              width: petal.size,
              height: petal.size * 1.28,
              animationDuration: `${petal.duration}s`,
              animationDelay: `${petal.delay}s`,
              '--drift': `${petal.drift}px`,
              '--spin': `${petal.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}

      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center text-foreground">
        <p className="font-serif text-xl italic text-white/85 md:text-2xl">
          {GARDEN.dedication} · {GARDEN.signature}
        </p>
        <Heart
          aria-hidden="true"
          className="animate-heart-beat mt-5 size-9 fill-rose-soft text-rose-soft drop-shadow-[0_0_20px_rgba(242,116,143,0.85)]"
        />
        <p className="mt-5 font-serif text-2xl md:text-3xl">
          {GARDEN.welcome} <span className="text-rose-soft">♡</span>
        </p>
        <div className="mt-6 h-[3px] w-56 overflow-hidden rounded-full bg-white/15">
          <div className="animate-load-bar h-full rounded-full bg-gradient-to-r from-coral to-rose" />
        </div>
        <span className="sr-only">Stepping into your little world…</span>
        <p className="mt-4 text-xs tracking-wide text-white/55" aria-hidden="true">
          Walking down the garden path…
        </p>
      </div>
    </div>
  )
}
