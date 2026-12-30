'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, Heart, Moon, Music2, Pause, Play, Sparkles, X } from 'lucide-react'
import { PROPOSAL } from '@/lib/garden-content'
import { gardenAudio } from '@/lib/audio'
import { cn } from '@/lib/utils'

type Props = {
  accepted: boolean
  onAccepted: () => void
  onLater: () => void
  onReplay: () => void
}

const SPARK_COLORS = ['#ff9ec2', '#ffd29a', '#c9b6ff', '#fff3d6', '#f2748f']

function Fireworks() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {[
        { left: '16%', top: '14%', delay: 0 },
        { left: '78%', top: '10%', delay: 0.55 },
        { left: '50%', top: '6%', delay: 1.05 },
        { left: '30%', top: '34%', delay: 1.6 },
        { left: '70%', top: '36%', delay: 2.1 },
      ].map((burst, b) => (
        <div key={b} className="absolute" style={{ left: burst.left, top: burst.top }}>
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i / 12) * Math.PI * 2
            const dist = 54 + (i % 3) * 22
            return (
              <span
                key={i}
                className="firework-spark absolute block size-1.5 rounded-full"
                style={
                  {
                    background: SPARK_COLORS[(i + b) % SPARK_COLORS.length],
                    boxShadow: `0 0 8px 2px ${SPARK_COLORS[(i + b) % SPARK_COLORS.length]}`,
                    animationDelay: `${burst.delay + (i % 4) * 0.05}s`,
                    animationIterationCount: 'infinite',
                    '--fx': `${Math.cos(angle) * dist}px`,
                    '--fy': `${Math.sin(angle) * dist}px`,
                  } as React.CSSProperties
                }
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}

export function ProposalDialog({ accepted, onAccepted, onLater, onReplay }: Props) {
  const [declined, setDeclined] = useState(false)
  const [hoverIndex, setHoverIndex] = useState(-1)
  const [playing, setPlaying] = useState(true)
  const yesRef = useRef<HTMLButtonElement>(null)
  const hoverRef = useRef(-1)

  useEffect(() => {
    if (!accepted && !declined) yesRef.current?.focus()
  }, [accepted, declined])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onLater()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onLater])

  function whisperNo() {
    hoverRef.current += 1
    setHoverIndex(hoverRef.current)
  }

  function handleNo() {
    gardenAudio.pluck()
    setDeclined(true)
  }

  function handleYes() {
    gardenAudio.chime()
    onAccepted()
  }

  function handleSongToggle() {
    setPlaying(gardenAudio.toggleAcceptanceSong())
  }

  function handleReplay() {
    gardenAudio.pluck()
    onReplay()
  }

  const noMessage =
    hoverIndex < 0
      ? PROPOSAL.noLabel
      : PROPOSAL.noHoverMessages[hoverIndex % PROPOSAL.noHoverMessages.length]
  const noHovering = hoverIndex >= 0

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="proposal-title"
    >
      <div className="animate-fade-in absolute inset-0 bg-ink/75 backdrop-blur-md" />

      <article
        className={cn(
          'animate-rise-in relative max-h-[94svh] w-full overflow-y-auto rounded-[30px] text-card-foreground shadow-[0_44px_110px_-30px_rgba(10,6,20,0.95)] ring-1 ring-white/60',
          accepted
            ? 'max-w-2xl bg-card'
            : declined
              ? 'max-w-lg bg-[linear-gradient(180deg,#2f3350_0%,#232744_60%,#1d2038_100%)] text-foreground ring-white/15'
              : 'max-w-xl bg-card',
        )}
      >
        {/* ── The question ─────────────────────────────────── */}
        {!accepted && !declined && (
          <div className="relative px-6 pb-7 pt-8 text-center md:px-10 md:pb-9 md:pt-10">
            <button
              type="button"
              onClick={onLater}
              aria-label="Step back for a moment"
              className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-mauve transition hover:bg-secondary hover:text-ink-text"
            >
              <X className="size-4" aria-hidden="true" />
            </button>

            <p className="mx-auto max-w-[86%] text-[10px] font-semibold uppercase tracking-[0.2em] text-rose">
              {PROPOSAL.eyebrow}
            </p>

            <div aria-hidden="true" className="mt-4 flex items-center justify-center gap-2 text-rose-soft">
              <span className="h-px w-10 bg-rose-soft/50" />
              <Heart className="animate-heart-beat size-5 fill-current" />
              <span className="h-px w-10 bg-rose-soft/50" />
            </div>

            <h2
              id="proposal-title"
              className="mx-auto mt-4 max-w-lg font-serif text-[32px] leading-[1.08] text-balance md:text-[42px]"
            >
              {PROPOSAL.title}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink-text/80">
              {PROPOSAL.body}
            </p>

            <div className="mt-8 flex flex-col items-center gap-3.5">
              <button
                ref={yesRef}
                type="button"
                onClick={handleYes}
                className="animate-yes-pulse inline-flex min-h-14 items-center justify-center rounded-full bg-gradient-to-r from-[#ff6fa5] via-[#f0488a] to-[#d9256f] px-10 py-4 text-[17px] font-bold tracking-wide text-primary-foreground outline-offset-4 focus-visible:outline-2 focus-visible:outline-rose-soft"
              >
                {PROPOSAL.yesLabel}
              </button>

              <button
                type="button"
                onClick={handleNo}
                onPointerEnter={whisperNo}
                onFocus={whisperNo}
                aria-label="No — that is okay too"
                className={cn(
                  '-mt-1 inline-flex min-h-12 items-center justify-center rounded-full border px-7 py-2.5 text-[15px] font-medium transition',
                  'border-[#c9b6ff]/50 bg-[#c9b6ff]/15 text-ink-text/80 hover:-translate-y-0.5 hover:border-[#c9b6ff] hover:bg-[#c9b6ff]/25 hover:text-ink-text',
                  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b7a2d6]',
                )}
              >
                <span key={noMessage} className="animate-whisper-in">
                  {noMessage}
                </span>
              </button>
              <span className="sr-only" role="status" aria-live="polite">
                {noHovering ? noMessage : ''}
              </span>
            </div>

            <p className="mt-6 text-[11px] text-mauve">Esc to step back for a moment</p>
          </div>
        )}

        {/* ── The calm NO ──────────────────────────────────── */}
        {!accepted && declined && (
          <div className="relative px-6 pb-8 pt-10 text-center md:px-10 md:pb-10">
            <div className="mx-auto grid size-16 place-items-center rounded-full bg-white/8 ring-1 ring-white/20">
              <Moon className="size-7 text-foreground/90" aria-hidden="true" />
            </div>
            <p
              id="proposal-title"
              className="mt-5 text-[10px] font-semibold uppercase tracking-[0.22em] text-foreground/60"
            >
              Calm sky over the garden
            </p>
            <h2 className="mt-2 font-serif text-[32px] leading-[1.08] text-balance text-foreground md:text-[40px]">
              {PROPOSAL.declinedTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-foreground/80">
              {PROPOSAL.declinedBody}
            </p>
            <button
              type="button"
              onClick={onLater}
              className="mx-auto mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-foreground px-7 py-3 text-sm font-semibold text-ink shadow-lg outline-offset-4 transition hover:bg-foreground/90 active:scale-[0.98]"
            >
              {PROPOSAL.declinedButton}
            </button>
          </div>
        )}

        {/* ── The YES celebration ──────────────────────────── */}
        {accepted && (
          <div className="relative px-6 pb-8 pt-9 text-center md:px-10 md:pb-10 md:pt-10">
            <Fireworks />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[30px]"
            >
              {Array.from({ length: 14 }).map((_, i) => (
                <span
                  key={i}
                  className="petal"
                  style={
                    {
                      left: `${4 + ((i * 29) % 92)}%`,
                      width: 9 + (i % 4) * 3,
                      height: 12 + (i % 4) * 4,
                      animationDuration: `${5.5 + (i % 5) * 0.9}s`,
                      animationDelay: `${(i % 7) * 0.4}s`,
                      '--drift': `${(i % 2 ? -1 : 1) * (30 + i * 3)}px`,
                      '--spin': `${360 + (i % 5) * 60}deg`,
                    } as React.CSSProperties
                  }
                />
              ))}
              {Array.from({ length: 10 }).map((_, i) => (
                <Heart
                  key={i}
                  className="animate-heart-float absolute fill-rose-soft text-rose-soft"
                  style={{
                    left: `${6 + ((i * 37) % 88)}%`,
                    bottom: '-14px',
                    width: `${13 + (i % 4) * 5}px`,
                    height: `${13 + (i % 4) * 5}px`,
                    animationDelay: `${(i % 6) * 0.5}s`,
                    animationDuration: `${4.5 + (i % 5) * 0.7}s`,
                    opacity: 0.55,
                  }}
                />
              ))}
            </div>

            <div className="relative">
              <div className="mx-auto grid size-16 place-items-center rounded-full bg-gradient-to-br from-coral to-rose text-primary-foreground shadow-[0_16px_34px_-12px_rgba(221,63,120,0.9)]">
                <Heart className="animate-heart-beat size-8 fill-current" aria-hidden="true" />
              </div>
              <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-rose">
                <Sparkles className="mr-1 inline size-3" aria-hidden="true" />
                She said yes
              </p>
              <h2
                id="proposal-title"
                className="mx-auto mt-2 max-w-lg font-serif text-[34px] leading-[1.04] text-balance md:text-[46px]"
              >
                {PROPOSAL.acceptedTitle}
              </h2>
              <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-ink-text/85">
                {PROPOSAL.acceptedBody}
              </p>
              <p className="mt-3 font-serif text-2xl italic text-ink-text">
                {PROPOSAL.acceptedSignature}
              </p>

              <div className="mx-auto mt-6 flex max-w-md items-center gap-2.5 rounded-2xl border border-border bg-white/70 p-2.5 pr-3 text-left sm:gap-3 sm:p-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-soft to-rose text-primary-foreground sm:size-12">
                  <Music2 className="size-4 sm:size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-base leading-tight sm:text-lg">
                    {PROPOSAL.songTitle}
                  </p>
                  <p className="truncate text-xs text-mauve">{PROPOSAL.songArtist}</p>
                </div>
                <button
                  type="button"
                  onClick={handleSongToggle}
                  aria-label={playing ? 'Pause the song' : 'Play the song'}
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-foreground transition hover:bg-ink/85"
                >
                  {playing ? (
                    <Pause className="size-4" aria-hidden="true" />
                  ) : (
                    <Play className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <a
                href={PROPOSAL.song}
                download="ed-sheeran-perfect.mp3"
                className="mx-auto mt-2.5 flex w-fit items-center gap-1.5 text-xs font-medium text-rose underline-offset-4 transition hover:underline"
              >
                <Download className="size-3.5" aria-hidden="true" />
                Download the song
              </a>

              <button
                type="button"
                onClick={handleReplay}
                className="mx-auto mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-7 py-3 text-sm font-semibold text-foreground shadow-lg outline-offset-4 transition hover:bg-ink/85 active:scale-[0.98]"
              >
                {PROPOSAL.replayLabel}
              </button>
              <p className="mt-3 text-[11px] text-mauve">
                The song keeps playing until you replay a fresh walk.
              </p>
            </div>
          </div>
        )}
      </article>
    </div>
  )
}
