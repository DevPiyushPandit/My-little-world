'use client'

import { Heart, Music2, Pause, Play } from 'lucide-react'
import { MEMORIES, PROPOSAL } from '@/lib/garden-content'
import { cn } from '@/lib/utils'

export function WorldChip({
  seenIds,
  partnerName,
  onOpen,
}: {
  seenIds: string[]
  partnerName: string | null
  onOpen: () => void
}) {
  const seenCount = MEMORIES.filter((m) => seenIds.includes(m.id)).length

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${seenCount} of ${MEMORIES.length} memories found. Open memories.`}
      className="pointer-events-auto absolute left-3 top-[60px] z-30 w-[208px] rounded-2xl bg-ink/70 px-3.5 py-2.5 text-left text-white shadow-xl ring-1 ring-white/10 backdrop-blur-md transition hover:bg-ink/85"
    >
      <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-rose-soft">
        <Heart className="size-3 fill-current" aria-hidden="true" />
        Our little world
      </span>
      <span className="mt-2 flex items-center gap-1" aria-hidden="true">
        {MEMORIES.map((memory) => (
          <span
            key={memory.id}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors',
              seenIds.includes(memory.id) ? 'bg-rose-soft' : 'bg-white/20',
            )}
          />
        ))}
      </span>
      <span className="mt-1 block text-[10px] text-white/65">
        {seenCount} of {MEMORIES.length} memories found · wander freely
      </span>
      {partnerName && (
        <span className="mt-1.5 flex items-center gap-1.5 text-[11px] text-white/75">
          <span className="animate-soft-pulse size-1.5 rounded-full bg-rose-soft" aria-hidden="true" />
          Walking with {partnerName}
        </span>
      )}
    </button>
  )
}

export function SongChip({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={playing}
      aria-label={playing ? 'Pause our song' : 'Play our song'}
      className="pointer-events-auto absolute left-3 top-[60px] z-30 inline-flex items-center gap-2.5 rounded-full bg-ink/70 py-1.5 pl-2 pr-3.5 text-left text-white shadow-xl ring-1 ring-white/10 backdrop-blur-md transition hover:bg-ink/85"
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-rose-soft to-rose text-primary-foreground">
        <Music2 className="size-4" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-rose-soft">
          {PROPOSAL.songTitle} · {PROPOSAL.songArtist.split(' · ')[0]}
        </span>
        <span className="text-xs font-medium text-white/90">
          {playing ? 'Playing on loop — tap to pause' : 'Paused — tap to play'}
        </span>
      </span>
      <span className="flex h-4 items-end gap-0.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn('animate-eq w-0.5 rounded-full bg-rose-soft', !playing && 'animate-none opacity-40')}
            style={{ animationDelay: `${i * 0.14}s`, height: `${8 + i * 3}px` }}
          />
        ))}
      </span>
      {playing ? (
        <Pause className="size-3.5 shrink-0 text-white/80" aria-hidden="true" />
      ) : (
        <Play className="size-3.5 shrink-0 text-white/80" aria-hidden="true" />
      )}
    </button>
  )
}

export function GardenToast({ text }: { text: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2"
    >
      <p className="animate-rise-in rounded-2xl bg-card/95 px-4 py-2.5 text-center font-serif text-[15px] italic leading-snug text-ink-text shadow-[0_16px_38px_-12px_rgba(18,10,26,0.85)] ring-1 ring-white/60 backdrop-blur">
        {text}
      </p>
    </div>
  )
}
