'use client'

import { Check, Heart, X } from 'lucide-react'
import { MEMORIES, PROMISE, type Memory } from '@/lib/garden-content'

export function MemoriesPanel({
  seen,
  letterRead,
  onSelect,
  onOpenPromise,
  onClose,
}: {
  seen: string[]
  letterRead: boolean
  onSelect: (memory: Memory) => void
  onOpenPromise: () => void
  onClose: () => void
}) {
  const seenCount = MEMORIES.filter((m) => seen.includes(m.id)).length

  return (
    <aside
      aria-label="Our memories"
      className="animate-rise-in fixed right-3 top-[62px] z-40 flex max-h-[calc(100svh-84px)] w-[min(340px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[24px] bg-card text-card-foreground shadow-[0_30px_70px_-24px_rgba(14,8,22,0.9)] ring-1 ring-white/60"
    >
      <header className="flex items-center justify-between px-4 pb-2 pt-3.5">
        <div>
          <h2 className="font-serif text-2xl">Memory stations</h2>
          <p className="text-[11px] text-mauve">
            {seenCount} of {MEMORIES.length} found · letter {letterRead ? 'read' : 'waiting'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close memories"
          className="grid size-8 place-items-center rounded-full text-mauve transition hover:bg-secondary hover:text-ink-text"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </header>

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-2">
        {MEMORIES.map((memory) => {
          const isSeen = seen.includes(memory.id)
          return (
            <button
              key={memory.id}
              type="button"
              onClick={() => onSelect(memory)}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-secondary focus-visible:bg-secondary"
            >
              <span className="relative shrink-0">
                <img src={memory.photo} alt="" className="size-14 rounded-xl object-cover" />
                {isSeen && (
                  <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-rose text-primary-foreground shadow-sm ring-2 ring-card">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-serif text-lg leading-tight">
                  {memory.title}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-mauve">
                  {memory.date} · {memory.spot}
                </span>
              </span>
              <span className="sr-only">{isSeen ? 'Seen' : 'Not seen yet'}</span>
            </button>
          )
        })}
      </div>

      <div className="border-t border-border/70 px-2 pb-1 pt-2">
        <button
          type="button"
          onClick={onOpenPromise}
          className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-secondary focus-visible:bg-secondary"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-coral to-rose text-primary-foreground shadow-sm">
            <Heart className="size-4 fill-current" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-serif text-base leading-tight">
              {PROMISE.title}
            </span>
            <span className="block text-[11px] text-mauve">Read it whenever you like</span>
          </span>
        </button>
      </div>

      <p className="flex items-start gap-2 px-4 py-3 text-[11px] leading-relaxed text-mauve">
        <Heart className="mt-0.5 size-3 shrink-0 fill-rose-soft text-rose-soft" aria-hidden="true" />
        Wander wherever you like. The memories, the letter on the rose bench, the promise, and the sky
        deck above the treehouse are all open — in any order.
      </p>
    </aside>
  )
}
