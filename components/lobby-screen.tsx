'use client'

import { useState } from 'react'
import { Check, Copy, Heart, Link2, Maximize2, RotateCcw } from 'lucide-react'
import {
  CHARACTERS,
  COLOR_SLOTS,
  GARDEN,
  HEIGHTS,
  SWATCHES,
  type CharacterColors,
  type CharacterPreset,
  type Profile,
} from '@/lib/garden-content'
import type { RemotePlayer } from '@/lib/garden-sync'
import { cn, toggleFullscreen } from '@/lib/utils'
import { CharacterPreview } from './character-preview'

type Props = {
  profile: Profile
  onChange: (next: Profile) => void
  onEnter: () => void
  others: RemotePlayer[]
  live: boolean
}

export function LobbyScreen({ profile, onChange, onEnter, others, live }: Props) {
  const [activeSlot, setActiveSlot] = useState<keyof CharacterColors>('hair')
  const [copied, setCopied] = useState(false)
  const preset = CHARACTERS.find((c) => c.id === profile.characterId) ?? CHARACTERS[0]
  const partner = others.find((o) => o.inGarden) ?? null

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      /* clipboard unavailable */
    }
  }

  function selectCharacter(character: CharacterPreset) {
    onChange({
      ...profile,
      characterId: character.id,
      name: character.defaultName,
      colors: { ...character.colors },
    })
  }

  function setColor(slot: keyof CharacterColors, value: string) {
    onChange({ ...profile, colors: { ...profile.colors, [slot]: value } })
  }

  function resetColors() {
    onChange({ ...profile, colors: { ...preset.colors } })
  }

  const slotLabel = COLOR_SLOTS.find((s) => s.key === activeSlot)?.label ?? 'Hair'

  return (
    <section
      aria-labelledby="lobby-title"
      className="relative min-h-svh w-full overflow-x-hidden overflow-y-auto bg-ink"
    >
      <img
        src="/images/lobby-bg.png"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 h-full w-full object-cover object-[42%_center]"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-b from-ink/65 via-ink/10 to-ink/60"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-r from-ink/40 via-transparent to-ink/25"
      />

      <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-6xl flex-col items-center justify-end gap-5 px-4 pb-8 pt-14 md:flex-row md:items-center md:justify-end md:gap-6 md:py-10 md:pb-10">
        <div className="w-full md:absolute md:left-8 md:top-7 md:max-w-md">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-ink/45 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-foreground/85 ring-1 ring-white/15 backdrop-blur-md">
            <Heart className="size-3 fill-rose-soft text-rose-soft" aria-hidden="true" />
            {GARDEN.welcome}
          </p>
          <h1
            id="lobby-title"
            className="mt-3 font-serif text-[1.9rem] leading-[1.1] text-foreground text-balance drop-shadow-[0_4px_20px_rgba(12,6,24,0.85)] md:text-[2.85rem]"
          >
            {GARDEN.lobbyTitle}
          </h1>
          <p className="mt-2 hidden max-w-sm font-serif text-[17px] italic leading-relaxed text-foreground/85 text-pretty drop-shadow-[0_2px_12px_rgba(12,6,24,0.9)] md:block">
            {GARDEN.inviteBody}
          </p>
        </div>

        <section
          aria-label={GARDEN.heading}
          className="animate-rise-in w-full max-w-[364px] rounded-[26px] bg-card/95 p-4 text-card-foreground shadow-[0_26px_64px_-20px_rgba(10,6,20,0.85)] ring-1 ring-white/60 backdrop-blur-sm md:mr-2 md:p-5"
        >
          <h2 className="font-serif text-[26px] font-medium leading-none">{GARDEN.heading}</h2>

          <div className="mt-3.5 grid grid-cols-2 gap-2" role="group" aria-label="Choose a character">
            {CHARACTERS.map((character) => {
              const active = profile.characterId === character.id
              const otherHere = Boolean(others.find((o) => o.slot === character.id && o.inGarden))
              return (
                <button
                  key={character.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectCharacter(character)}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-medium transition',
                    active
                      ? 'border-rose bg-[#fdeef2] text-ink-text shadow-[0_0_0_3px_rgba(221,63,120,0.1)]'
                      : 'border-border bg-white/60 text-ink-text/80 hover:border-rose/40',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-7 shrink-0 place-items-center rounded-full font-serif text-sm font-semibold',
                      character.id === CHARACTERS[0].id
                        ? 'bg-blush text-rose'
                        : 'bg-[#ece4dd] text-[#6f5b66]',
                    )}
                    aria-hidden="true"
                  >
                    {character.initial}
                  </span>
                  {character.label}
                  {otherHere && (
                    <span className="ml-auto flex shrink-0 items-center" title="In the garden now">
                      <span className="animate-soft-pulse size-2 rounded-full bg-rose" aria-hidden="true" />
                      <span className="sr-only">is in the garden now</span>
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {live && (
            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-rose/25 bg-rose/5 px-2.5 py-2">
              <span
                className="grid size-7 shrink-0 place-items-center rounded-full bg-rose/10 text-rose"
                aria-hidden="true"
              >
                <Link2 className="size-3.5" />
              </span>
              <p className="min-w-0 flex-1 text-[11px] leading-snug text-ink-text/85">
                {partner ? (
                  <>
                    <span className="font-semibold">{partner.name}</span> is in the garden — step in!
                  </>
                ) : (
                  GARDEN.inviteBody
                )}
              </p>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose/30 bg-white/75 px-2.5 py-1.5 text-[11px] font-semibold text-rose transition hover:bg-white"
              >
                {copied ? (
                  <Check className="size-3" aria-hidden="true" />
                ) : (
                  <Copy className="size-3" aria-hidden="true" />
                )}
                {copied ? GARDEN.inviteCopied : GARDEN.inviteCopy}
              </button>
            </div>
          )}

          <div className="mt-2.5 grid grid-cols-3 gap-1.5" role="group" aria-label="Height">
            {HEIGHTS.map((height) => {
              const active = profile.height === height.id
              return (
                <button
                  key={height.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ ...profile, height: height.id })}
                  className={cn(
                    'rounded-full border px-2 py-1.5 text-xs font-medium transition',
                    active
                      ? 'border-rose bg-[#fdeef2] text-ink-text shadow-[0_0_0_3px_rgba(221,63,120,0.1)]'
                      : 'border-border bg-white/50 text-ink-text/70 hover:border-rose/40',
                  )}
                >
                  {height.label}
                </button>
              )
            })}
          </div>

          <div className="relative mt-3 h-36 overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-b from-[#fdeef2] via-[#fbeff0] to-[#f9e6e2] md:h-40">
            <div className="absolute inset-x-0 bottom-6 top-0">
              <CharacterPreview profile={profile} />
            </div>
            <p className="pointer-events-none absolute inset-x-0 bottom-1.5 text-center font-serif text-xs italic text-mauve">
              {GARDEN.dragHint}
            </p>
          </div>

          <div className="mt-3 rounded-2xl border border-border bg-white/55 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-ink-text">Style &amp; Colors</span>
              <button
                type="button"
                onClick={resetColors}
                className="inline-flex items-center gap-1 text-xs text-mauve underline-offset-2 transition hover:text-rose hover:underline"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                Reset
              </button>
            </div>

            <div className="mt-2 grid grid-cols-4 gap-1.5" role="group" aria-label="Part to recolor">
              {COLOR_SLOTS.map((slot) => {
                const active = activeSlot === slot.key
                return (
                  <button
                    key={slot.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveSlot(slot.key)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-lg border px-1 py-1.5 text-[11px] font-medium transition',
                      active
                        ? 'border-rose bg-white text-ink-text shadow-sm'
                        : 'border-border bg-white/40 text-ink-text/70 hover:border-rose/40',
                    )}
                  >
                    {slot.label}
                    <span
                      className="size-3.5 rounded-full border border-black/10"
                      style={{ background: profile.colors[slot.key] }}
                      aria-hidden="true"
                    />
                  </button>
                )
              })}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {SWATCHES.map((swatch) => {
                const selected =
                  profile.colors[activeSlot].toLowerCase() === swatch.value.toLowerCase()
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    title={swatch.name}
                    aria-label={`${slotLabel}: ${swatch.name}`}
                    aria-pressed={selected}
                    onClick={() => setColor(activeSlot, swatch.value)}
                    className={cn(
                      'size-6 rounded-full border-2 transition hover:scale-110',
                      selected
                        ? 'scale-110 border-rose shadow-[0_0_0_2px_rgba(221,63,120,0.22)]'
                        : 'border-white/90 shadow-[0_1px_3px_rgba(58,39,51,0.28)]',
                    )}
                    style={{ background: swatch.value }}
                  />
                )
              })}
              <label
                title={`Custom ${slotLabel.toLowerCase()} color`}
                className="relative size-6 cursor-pointer rounded-full border-2 border-white/90 shadow-[0_1px_3px_rgba(58,39,51,0.28)] transition hover:scale-110"
                style={{
                  background:
                    'conic-gradient(from 180deg, #ff8a8a, #ffd18a, #c6f29a, #8fd9ff, #b39aff, #ff8ad1, #ff8a8a)',
                }}
              >
                <span className="sr-only">Custom {slotLabel.toLowerCase()} color</span>
                <input
                  type="color"
                  value={profile.colors[activeSlot]}
                  onChange={(e) => setColor(activeSlot, e.target.value)}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
              </label>
            </div>
          </div>

          <label
            htmlFor="walker-name"
            className="mt-3.5 block text-[13px] font-medium text-ink-text"
          >
            Your name
          </label>
          <input
            id="walker-name"
            type="text"
            value={profile.name}
            maxLength={18}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => onChange({ ...profile, name: e.target.value })}
            placeholder="Your name"
            className="mt-1 w-full rounded-xl border border-border bg-white/85 px-3.5 py-2.5 text-sm text-ink-text outline-none transition placeholder:text-mauve/70 focus:border-rose focus:ring-2 focus:ring-rose/20"
          />
          <p className="mt-1.5 text-[11px] italic text-mauve">{GARDEN.nameHelper}</p>

          <button
            type="button"
            onClick={onEnter}
            className="mt-3.5 w-full rounded-full bg-gradient-to-r from-coral to-rose px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_26px_-8px_rgba(221,63,120,0.75)] transition hover:brightness-105 active:scale-[0.99]"
          >
            {partner && partner.inGarden ? `Join ${partner.name} in the garden` : GARDEN.enterLabel}
          </button>
        </section>
      </div>

      <button
        type="button"
        onClick={toggleFullscreen}
        aria-label="Toggle fullscreen"
        className="absolute bottom-4 left-4 z-10 hidden size-10 place-items-center rounded-full bg-white/90 text-ink shadow-lg transition hover:bg-white md:grid"
      >
        <Maximize2 className="size-4" aria-hidden="true" />
      </button>
    </section>
  )
}
