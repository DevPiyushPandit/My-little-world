'use client'

import { useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Hand,
  Heart,
  Maximize2,
  Moon,
  Move,
  Music,
  Settings2,
  Smile,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { GARDEN, type GardenSettings } from '@/lib/garden-content'
import { cn } from '@/lib/utils'
import type { MoveInput, ReactionKind } from './garden-world'

export type Prompt = { label: string; detail?: string } | null

type Props = {
  settings: GardenSettings
  night: boolean
  stargazing: boolean
  proposalGazing: boolean
  stargazeCaption: { title: string; detail: string } | null
  reactionsOpen: boolean
  prompt: Prompt
  onOpenMemories: () => void
  onToggleReactions: () => void
  onReact: (kind: ReactionKind) => void
  onToggleSound: () => void
  onToggleMusic: () => void
  onToggleFullscreen: () => void
  onOpenSettings: () => void
  onToggleNight: () => void
  onToggleStargaze: () => void
  onInteract: () => void
  onJump: () => void
  onExitStargazing: () => void
  moveInput: React.RefObject<MoveInput>
}

const REACTIONS: { kind: ReactionKind; label: string; Icon: typeof Hand }[] = [
  { kind: 'wave', label: 'Wave', Icon: Hand },
  { kind: 'agree', label: 'Agree', Icon: Check },
  { kind: 'kiss', label: 'Blow a kiss', Icon: Heart },
  { kind: 'dance', label: 'Dance', Icon: Music },
]

function ToolButton({
  label,
  hint,
  active,
  onClick,
  children,
}: {
  label: string
  hint?: string
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={hint ? `${label} (${hint})` : label}
      title={hint ? `${label} · ${hint}` : label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'pointer-events-auto grid size-8 place-items-center rounded-full transition sm:size-9',
        active ? 'bg-white/20 text-white' : 'text-white/85 hover:bg-white/10 hover:text-white',
      )}
    >
      {children}
    </button>
  )
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-wide text-white/90">
      {children}
    </kbd>
  )
}

function Joystick({ moveInput }: { moveInput: React.RefObject<MoveInput> }) {
  const baseRef = useRef<HTMLDivElement>(null)
  const activeRef = useRef<number | null>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })

  function update(e: React.PointerEvent<HTMLDivElement>) {
    const base = baseRef.current
    if (!base) return
    const rect = base.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const radius = rect.width / 2 - 16
    let dx = e.clientX - cx
    let dy = e.clientY - cy
    const len = Math.hypot(dx, dy)
    if (len > radius) {
      dx = (dx / len) * radius
      dy = (dy / len) * radius
    }
    setKnob({ x: dx, y: dy })
    moveInput.current = { x: dx / radius, y: -dy / radius }
  }

  function end(e: React.PointerEvent<HTMLDivElement>) {
    if (activeRef.current !== e.pointerId) return
    activeRef.current = null
    setKnob({ x: 0, y: 0 })
    moveInput.current = { x: 0, y: 0 }
  }

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Walk control. Drag to walk in any direction."
      onPointerDown={(e) => {
        activeRef.current = e.pointerId
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          /* ignore */
        }
        update(e)
      }}
      onPointerMove={(e) => {
        if (activeRef.current === e.pointerId) update(e)
      }}
      onPointerUp={end}
      onPointerCancel={end}
      className="relative size-28 touch-none rounded-full bg-ink/45 ring-1 ring-white/25 backdrop-blur-sm"
    >
      <div className="pointer-events-none absolute inset-3 rounded-full border border-white/20" />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 grid size-12 place-items-center rounded-full bg-white/90 text-ink shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      >
        <Move className="size-5" aria-hidden="true" />
      </div>
    </div>
  )
}

export function GardenHud({
  settings,
  night,
  stargazing,
  proposalGazing,
  stargazeCaption,
  reactionsOpen,
  prompt,
  onOpenMemories,
  onToggleReactions,
  onReact,
  onToggleSound,
  onToggleMusic,
  onToggleFullscreen,
  onOpenSettings,
  onToggleNight,
  onToggleStargaze,
  onInteract,
  onJump,
  onExitStargazing,
  moveInput,
}: Props) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none">
      {settings.hud && (
        <>
          {/* Top-left — the name of this little world */}
          <div className="absolute left-2.5 top-3 flex items-center gap-1.5 rounded-full bg-ink/70 py-1.5 pl-2 pr-2 text-white shadow-xl ring-1 ring-white/10 backdrop-blur-md sm:left-3 sm:gap-2.5 sm:pl-3.5 sm:pr-1.5">
            <span
              className="animate-soft-pulse size-1.5 shrink-0 rounded-full bg-rose-soft sm:size-2"
              aria-hidden="true"
            />
            <span className="flex items-center gap-1 whitespace-nowrap text-[11px] font-medium tracking-wide text-white/90 sm:text-[13px]">
              {GARDEN.name}
              <Heart className="size-3 fill-rose-soft text-rose-soft" aria-hidden="true" />
            </span>
            <button
              type="button"
              onClick={onOpenMemories}
              className="pointer-events-auto hidden items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-soft to-rose px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-[0_6px_18px_-6px_rgba(221,63,120,0.95)] transition hover:brightness-110 active:scale-95 sm:flex"
            >
              <Heart className="size-3.5 fill-current" aria-hidden="true" />
              Memories
            </button>
          </div>

          {/* Top right toolbar */}
          <div className="absolute right-3 top-3 flex items-center gap-0.5 rounded-full bg-ink/70 p-1 text-white shadow-xl ring-1 ring-white/10 backdrop-blur-md sm:p-1.5">
            <ToolButton
              label={stargazing ? 'Back to the garden view' : 'Stargaze'}
              hint="T"
              active={stargazing}
              onClick={onToggleStargaze}
            >
              <Sparkles className="size-[18px]" aria-hidden="true" />
            </ToolButton>
            <div className="hidden sm:block">
              <ToolButton
                label="Reactions"
                hint="H"
                active={reactionsOpen}
                onClick={onToggleReactions}
              >
                <Smile className="size-[18px]" aria-hidden="true" />
              </ToolButton>
            </div>
            <ToolButton
              label={settings.music ? 'Turn music off' : 'Turn music on'}
              active={settings.music}
              onClick={onToggleMusic}
            >
              <Music className="size-[18px]" aria-hidden="true" />
            </ToolButton>
            <ToolButton
              label={settings.sound ? 'Mute sound' : 'Turn sound on'}
              hint="M"
              onClick={onToggleSound}
            >
              {settings.sound ? (
                <Volume2 className="size-[18px]" aria-hidden="true" />
              ) : (
                <VolumeX className="size-[18px]" aria-hidden="true" />
              )}
            </ToolButton>
            <div className="hidden sm:block">
              <ToolButton label="Fullscreen" hint="F" onClick={onToggleFullscreen}>
                <Maximize2 className="size-[17px]" aria-hidden="true" />
              </ToolButton>
            </div>
            <ToolButton label="Settings" hint="Esc" onClick={onOpenSettings}>
              <Settings2 className="size-[18px]" aria-hidden="true" />
            </ToolButton>
          </div>
        </>
      )}

      {/* Night / Day toggle */}
      {settings.hud && !stargazing && (
        <button
          type="button"
          onClick={onToggleNight}
          className="pointer-events-auto absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-ink/70 px-4 py-2 text-[13px] font-medium text-white ring-1 ring-white/10 backdrop-blur-md transition hover:bg-ink/85"
        >
          {night ? (
            <Sun className="size-4" aria-hidden="true" />
          ) : (
            <Moon className="size-4" aria-hidden="true" />
          )}
          {night ? 'Day' : 'Night'}
        </button>
      )}

      {/* Reaction bar */}
      {reactionsOpen && !stargazing && (
        <div className="animate-rise-in pointer-events-auto absolute bottom-56 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-ink/75 p-1.5 text-white shadow-xl ring-1 ring-white/10 backdrop-blur-md md:bottom-40">
          {REACTIONS.map(({ kind, label, Icon }) => (
            <button
              key={kind}
              type="button"
              onClick={() => onReact(kind)}
              className="flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium text-white/90 transition hover:bg-white/10 hover:text-white sm:px-3.5"
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Nearby interaction prompt */}
      {prompt && !stargazing && (
        <button
          type="button"
          onClick={onInteract}
          className="animate-prompt-bob pointer-events-auto absolute bottom-40 left-1/2 flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full bg-card/95 py-2 pl-2.5 pr-4 text-ink-text shadow-[0_16px_38px_-12px_rgba(18,10,26,0.85)] ring-1 ring-white/60 backdrop-blur md:bottom-24"
        >
          <kbd className="hidden rounded-md bg-ink px-2 py-0.5 font-sans text-[11px] font-semibold text-white sm:inline">
            E
          </kbd>
          <span className="shrink-0 font-serif text-base italic leading-none">{prompt.label}</span>
          {prompt.detail && (
            <>
              <span className="shrink-0 text-ink-text/45">·</span>
              <span className="truncate text-[13px] text-ink-text/80">{prompt.detail}</span>
            </>
          )}
        </button>
      )}

      {/* Bottom-centre invitation */}
      {settings.hud && !stargazing && !prompt && !reactionsOpen && (
        <p className="animate-rise-in pointer-events-none absolute bottom-[150px] left-1/2 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 text-center text-[11px] leading-snug text-white/85 drop-shadow-[0_2px_10px_rgba(12,8,24,0.9)] md:bottom-16 md:text-xs">
          Take a little walk. There are memories waiting for you. ✨
        </p>
      )}

      {/* Desktop control hints */}
      {settings.hud && !stargazing && (
        <div className="absolute bottom-4 left-4 hidden items-center gap-3 rounded-full bg-ink/45 px-4 py-2 text-[11px] text-white/80 backdrop-blur-sm pointer-coarse:hidden md:flex">
          <span className="flex items-center gap-1.5">
            <Kbd>W A S D</Kbd> walk
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>Drag</Kbd> look
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>E</Kbd> interact
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>Space</Kbd> jump
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>T</Kbd> stargazing
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>V</Kbd> camera
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>H</Kbd> react
          </span>
        </div>
      )}

      {/* Touch joystick + jump */}
      {!stargazing && (
        <>
          <div className="pointer-events-auto absolute bottom-4 left-4 hidden touch-none pointer-coarse:block">
            <Joystick moveInput={moveInput} />
          </div>
          <button
            type="button"
            onClick={onJump}
            aria-label="Jump"
            className="pointer-events-auto absolute bottom-6 right-24 hidden size-16 touch-none place-items-center rounded-full bg-white/90 text-ink shadow-lg ring-1 ring-white/60 transition active:scale-95 pointer-coarse:grid"
          >
            <ArrowUp className="size-6" aria-hidden="true" />
          </button>
        </>
      )}

      {/* Stargazing overlay */}
      {stargazing && (
        <div className="absolute bottom-20 left-4 right-4 flex flex-col items-start gap-3 md:bottom-14 md:left-8">
          <div className="animate-rise-in pointer-events-none">
            <p className="font-serif text-xl text-white drop-shadow-[0_2px_12px_rgba(14,10,35,0.85)] md:text-2xl">
              {stargazeCaption?.title ?? 'Stargazing under the infinite sky'}
            </p>
            <p className="mt-1 text-xs text-white/75">
              {stargazeCaption?.detail ?? 'Press Esc, tap, or move to exit'}
            </p>
          </div>
          {!proposalGazing && (
            <button
              type="button"
              onClick={onExitStargazing}
              className="animate-rise-in pointer-events-auto flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-[13px] font-semibold text-ink shadow-lg transition hover:bg-white"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Behind you
            </button>
          )}
        </div>
      )}
    </div>
  )
}
