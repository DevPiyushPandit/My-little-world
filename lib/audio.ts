/**
 * Tiny generative music box + chimes, built on the Web Audio API so the
 * garden needs no audio files. The acceptance song, however, is a real
 * mp3 (see PROPOSAL.song in garden-content.ts) played through an <audio>
 * element, with a small Web Audio fallback if the file is missing.
 * Everything is created lazily on the first user gesture and fails
 * silently where audio is unavailable.
 */

const MELODY: (number | null)[] = [
  0, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 2, 0, null, 2, null, 3, 4, 5, 4, 3, 2, 1, 2, 0, 2, 3, 4, 5,
  4, 3, null, null,
]

const NOTES = [369.99, 415.3, 466.16, 554.37, 622.25, 739.99] // F#4 G#4 A#4 C#5 D#5 F#5

// "Perfect" (Ed Sheeran) progression in Ab for the fallback acceptance loop:
// Ab – Fm – Db – Eb.
const SONG_CHORDS = [
  [207.65, 261.63, 311.13, 415.3],
  [174.61, 207.65, 261.63, 349.23],
  [138.59, 207.65, 277.18, 349.23],
  [155.56, 233.08, 311.13, 392.0],
]

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

class GardenAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicBus: GainNode | null = null
  private musicTimer: ReturnType<typeof setTimeout> | null = null
  private musicStep = 0
  private soundOn = true
  private musicOn = true
  private volume = 0.8

  private songEl: HTMLAudioElement | null = null
  private songActive = false
  private songPausedByUser = false
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null
  private fallbackStep = 0

  unlock() {
    if (typeof window === 'undefined') return
    if (this.ctx) {
      this.ctx.resume().catch(() => {})
      return
    }
    try {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0
      this.master.connect(this.ctx.destination)
      this.musicBus = this.ctx.createGain()
      this.musicBus.gain.value = 0.55
      this.musicBus.connect(this.master)
      this.ctx.resume().catch(() => {})
    } catch {
      this.ctx = null
    }
  }

  configure(opts: { sound: boolean; music: boolean; volume: number }) {
    this.soundOn = opts.sound
    this.musicOn = opts.music
    this.volume = clamp01(opts.volume)
    this.applyGain()
    this.applySongVolume()
    if (this.ctx && this.soundOn && this.musicOn && !this.songActive) this.scheduleMusic()
    else this.stopMusic()
  }

  private applyGain() {
    if (!this.ctx || !this.master) return
    const target = this.soundOn ? this.volume * 0.6 : 0
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08)
  }

  private songVolume() {
    return this.soundOn ? this.volume * 0.9 : 0
  }

  private applySongVolume() {
    if (this.songEl) this.songEl.volume = this.songVolume()
  }

  private stopMusic() {
    if (this.musicTimer) {
      clearTimeout(this.musicTimer)
      this.musicTimer = null
    }
  }

  private scheduleMusic() {
    if (this.musicTimer || !this.ctx) return
    const step = () => {
      this.musicTimer = null
      if (!this.ctx || !this.soundOn || !this.musicOn || this.songActive) return
      const note = MELODY[this.musicStep % MELODY.length]
      this.musicStep += 1
      if (note !== null) {
        this.tone(NOTES[note], this.ctx.currentTime + 0.02, 0.11, 2.2, this.musicBus ?? undefined)
      }
      this.musicTimer = setTimeout(step, 520)
    }
    this.musicTimer = setTimeout(step, 400)
  }

  private tone(
    freq: number,
    when: number,
    gain: number,
    duration: number,
    bus?: AudioNode,
  ) {
    if (!this.ctx) return
    const out = bus ?? this.ctx.destination
    try {
      const osc = this.ctx.createOscillator()
      const shimmer = this.ctx.createOscillator()
      const g = this.ctx.createGain()
      const gShimmer = this.ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.value = freq
      shimmer.type = 'sine'
      shimmer.frequency.value = freq * 2.002
      gShimmer.gain.value = 0.16
      osc.connect(g)
      shimmer.connect(gShimmer)
      gShimmer.connect(g)
      g.gain.setValueAtTime(0.0001, when)
      g.gain.linearRampToValueAtTime(gain, when + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, when + duration)
      g.connect(out)
      osc.start(when)
      shimmer.start(when)
      osc.stop(when + duration + 0.05)
      shimmer.stop(when + duration + 0.05)
    } catch {
      /* silent */
    }
  }

  /** Soft chime when a memory frame opens. */
  chime() {
    if (!this.ctx || !this.soundOn) return
    const now = this.ctx.currentTime
    this.tone(739.99, now + 0.01, 0.14, 1.6, this.master ?? undefined)
    this.tone(1108.73, now + 0.12, 0.09, 1.9, this.master ?? undefined)
  }

  /** Light pluck for reactions and UI moments. */
  pluck() {
    if (!this.ctx || !this.soundOn) return
    this.tone(622.25, this.ctx.currentTime + 0.01, 0.1, 0.55, this.master ?? undefined)
  }

  // ── Acceptance song ───────────────────────────────────────

  /**
   * Plays the acceptance mp3 on loop. If the file cannot be loaded,
   * falls back to a gentle Web Audio arrangement so the moment still
   * has music. Returns the <audio> element's play promise outcome.
   */
  playAcceptanceSong(url: string) {
    if (typeof window === 'undefined') return
    this.stopAcceptanceSong()
    this.songActive = true
    this.songPausedByUser = false
    this.stopMusic()
    this.applyGain()
    try {
      const audio = new Audio(url)
      audio.loop = true
      audio.preload = 'auto'
      audio.volume = this.songVolume()
      this.songEl = audio
      const fallback = () => {
        if (this.songActive) this.startSongFallback()
      }
      audio.addEventListener('error', fallback, { once: true })
      audio
        .play()
        .catch((err: unknown) => {
          const name = (err as { name?: string } | null)?.name
          if (this.songActive && name !== 'AbortError') fallback()
        })
    } catch {
      this.startSongFallback()
    }
  }

  /** Pause / resume the acceptance song. Returns true while playing. */
  toggleAcceptanceSong() {
    const el = this.songEl
    if (!el) {
      if (this.songActive) {
        this.songPausedByUser = !this.songPausedByUser
        if (!this.songPausedByUser) this.startSongFallback()
        else this.stopSongFallback()
        return !this.songPausedByUser
      }
      return false
    }
    if (el.paused) {
      this.songPausedByUser = false
      el.play().catch(() => {})
      return true
    }
    this.songPausedByUser = true
    el.pause()
    return false
  }

  isAcceptanceSongPlaying() {
    if (this.songEl) return !this.songEl.paused
    return this.songActive && !this.songPausedByUser && Boolean(this.fallbackTimer)
  }

  stopAcceptanceSong() {
    this.songActive = false
    this.songPausedByUser = false
    if (this.songEl) {
      try {
        this.songEl.pause()
        this.songEl.removeAttribute('src')
        this.songEl.load()
      } catch {
        /* ignore */
      }
      this.songEl = null
    }
    this.stopSongFallback()
    if (this.soundOn && this.musicOn) this.scheduleMusic()
  }

  private stopSongFallback() {
    if (this.fallbackTimer) {
      clearTimeout(this.fallbackTimer)
      this.fallbackTimer = null
    }
  }

  private startSongFallback() {
    if (!this.ctx || this.fallbackTimer || !this.songActive || this.songPausedByUser) return
    const step = () => {
      this.fallbackTimer = null
      if (!this.ctx || !this.songActive || this.songPausedByUser) return
      const chord = SONG_CHORDS[this.fallbackStep % SONG_CHORDS.length]
      const now = this.ctx.currentTime + 0.02
      const pattern = [0, 1, 2, 3, 2, 1, 2, 3]
      for (let i = 0; i < pattern.length; i++) {
        const note = chord[pattern[i]]
        const bus = this.fallbackStep % 2 === 0 ? this.musicBus : this.musicBus
        this.tone(note, now + i * 0.28, i % 2 === 0 ? 0.12 : 0.085, 1.7, bus ?? undefined)
      }
      this.tone(chord[0] / 2, now, 0.14, 2.4, this.musicBus ?? undefined)
      this.fallbackStep += 1
      this.fallbackTimer = setTimeout(step, 8 * 0.28 * 1000)
    }
    step()
  }
}

export const gardenAudio = new GardenAudio()
