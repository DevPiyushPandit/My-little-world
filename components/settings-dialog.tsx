'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import type { GardenSettings } from '@/lib/garden-content'
import { cn } from '@/lib/utils'

type Props = {
  settings: GardenSettings
  onChange: (patch: Partial<GardenSettings>) => void
  onClose: () => void
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" className="flex gap-0.5 rounded-full border border-border bg-secondary p-0.5">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex-1 rounded-full px-2 py-1.5 text-xs font-medium transition',
              active
                ? 'bg-white text-ink-text shadow-sm ring-1 ring-border'
                : 'text-mauve hover:text-ink-text',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] text-ink-text">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-10 shrink-0 rounded-full transition-colors',
          checked ? 'bg-rose' : 'bg-border',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-[18px]' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  )
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (value: number) => void
}) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-[13px] text-ink-text">
        {label}
        <span className="text-xs tabular-nums text-mauve">{display}</span>
      </span>
      <input
        type="range"
        className="garden-range mt-2 w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}

export function SettingsDialog({ settings, onChange, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close settings"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-ink/60 backdrop-blur-sm"
      />
      <div className="animate-rise-in relative max-h-[88svh] w-full max-w-sm overflow-y-auto rounded-[26px] bg-card p-5 text-card-foreground shadow-[0_40px_90px_-30px_rgba(14,8,22,0.95)] ring-1 ring-white/50">
        <div className="flex items-center justify-between">
          <h2 id="settings-title" className="font-serif text-2xl">
            Settings
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="grid size-8 place-items-center rounded-full text-mauve transition hover:bg-secondary hover:text-ink-text"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <h3 className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-mauve">
          View &amp; controls
        </h3>
        <div className="mt-2 space-y-3">
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink-text">Camera</p>
            <Segmented
              options={[
                { value: 'shoulder', label: 'Over the shoulder' },
                { value: 'eyes', label: 'Through their eyes' },
              ]}
              value={settings.camera}
              onChange={(camera) => onChange({ camera })}
            />
          </div>
          <SliderRow
            label="Field of view"
            value={settings.fov}
            min={55}
            max={95}
            step={1}
            display={`${settings.fov}°`}
            onChange={(fov) => onChange({ fov })}
          />
          <SliderRow
            label="Look sensitivity"
            value={settings.sensitivity}
            min={0.5}
            max={2}
            step={0.05}
            display={`${settings.sensitivity.toFixed(2)}x`}
            onChange={(sensitivity) => onChange({ sensitivity })}
          />
          <ToggleRow
            label="Names above people"
            checked={settings.names}
            onChange={(names) => onChange({ names })}
          />
          <ToggleRow
            label="HUD (top bar and controls)"
            checked={settings.hud}
            onChange={(hud) => onChange({ hud })}
          />
        </div>

        <h3 className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-mauve">
          Graphics &amp; performance
        </h3>
        <div className="mt-2">
          <Segmented
            options={[
              { value: 'low', label: 'Low' },
              { value: 'balanced', label: 'Balanced' },
              { value: 'high', label: 'High' },
            ]}
            value={settings.graphics}
            onChange={(graphics) => onChange({ graphics })}
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-mauve">
            Changes the detail of falling petals, image sharpness and resolution.
          </p>
        </div>

        <h3 className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-mauve">
          Audio
        </h3>
        <div className="mt-2 space-y-3">
          <ToggleRow
            label="Sound"
            checked={settings.sound}
            onChange={(sound) => onChange({ sound })}
          />
          <SliderRow
            label="Volume"
            value={settings.volume}
            min={0}
            max={100}
            step={1}
            display={`${settings.volume}%`}
            onChange={(volume) => onChange({ volume })}
          />
          <ToggleRow
            label="Gentle melody"
            checked={settings.music}
            onChange={(music) => onChange({ music })}
          />
        </div>

        <p className="mt-5 text-center text-[11px] text-mauve">
          Esc closes settings · T opens stargazing
        </p>
      </div>
    </div>
  )
}
