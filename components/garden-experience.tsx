'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BENCH_LETTER,
  CHARACTERS,
  DEFAULT_SETTINGS,
  LETTER_NEXT_HINT,
  MEMORIES,
  PROPOSAL,
  type GardenSettings,
  type Profile,
} from '@/lib/garden-content'
import { gardenAudio } from '@/lib/audio'
import { useGardenSync, type LocalPlayerState, type ReactionKind } from '@/lib/garden-sync'
import { toggleFullscreen } from '@/lib/utils'
import { WelcomeScreen } from './welcome-screen'
import { LobbyScreen } from './lobby-screen'
import { LoadingScreen } from './loading-screen'
import { GardenWorld, type MoveInput, type NearSpot, type PlayerCommand } from './garden-world'
import { GardenHud, type Prompt } from './garden-hud'
import { GardenToast, SongChip, WorldChip } from './garden-overlays'
import { MemoryModal } from './memory-modal'
import { MemoriesPanel } from './memories-panel'
import { SettingsDialog } from './settings-dialog'
import { ProposalDialog } from './proposal-dialog'
import { PromiseDialog } from './promise-dialog'
import { LetterDialog } from './letter-dialog'

type Phase = 'welcome' | 'lobby' | 'loading' | 'fading' | 'garden'

function initialProfile(): Profile {
  const preset = CHARACTERS[0]
  return {
    characterId: preset.id,
    name: preset.defaultName,
    height: 'average',
    colors: { ...preset.colors },
  }
}

function promptFor(spot: NearSpot | null, accepted: boolean): Prompt {
  if (!spot) return null
  switch (spot.kind) {
    case 'memory': {
      const memory = MEMORIES.find((m) => m.id === spot.id)
      return { label: 'Open memory', detail: memory?.title }
    }
    case 'bench':
      return { label: 'Sit & read the letter', detail: 'on the rose bench' }
    case 'benchSitting':
      return { label: 'Read the letter again', detail: 'Space to hop up' }
    case 'ladder':
      return { label: 'Climb to the sky deck', detail: 'look up when you arrive' }
    case 'ladderTop':
      return { label: 'Climb down', detail: 'back to the garden' }
    case 'sky':
      return accepted
        ? { label: 'Look up at the stars again', detail: 'our song is still playing' }
        : { label: 'Look up — the sky is waiting', detail: 'whenever you are ready' }
  }
}

export function GardenExperience({ clientId, live }: { clientId: string; live: boolean }) {
  const {
    room,
    players,
    join,
    leave,
    sendState,
    sendReaction,
    markSeen,
    markLetterRead,
    setGazing,
    accept,
    resetProgress,
  } = useGardenSync()

  const [phase, setPhase] = useState<Phase>('welcome')
  const [profile, setProfile] = useState<Profile>(initialProfile)
  const [settings, setSettings] = useState<GardenSettings>(DEFAULT_SETTINGS)
  const [night, setNight] = useState(true)
  const [localGazing, setLocalGazing] = useState(false)
  const [onDeck, setOnDeck] = useState(false)
  const [reaction, setReaction] = useState<{ kind: ReactionKind; seq: number } | null>(null)
  const reactionSeq = useRef(0)
  const [reactionsOpen, setReactionsOpen] = useState(false)
  const [memoriesOpen, setMemoriesOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [nearSpot, setNearSpot] = useState<NearSpot | null>(null)
  const [activeMemoryId, setActiveMemoryId] = useState<string | null>(null)
  const [promiseOpen, setPromiseOpen] = useState(false)
  const [letterOpen, setLetterOpen] = useState(false)
  const [proposalOpen, setProposalOpen] = useState(false)
  const [optimisticAccepted, setOptimisticAccepted] = useState(false)
  const [songPlaying, setSongPlaying] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [localSeen, setLocalSeen] = useState<string[]>([])
  const [localLetterRead, setLocalLetterRead] = useState(false)
  const songStarted = useRef(false)
  const toastTimer = useRef<number | null>(null)
  const prevPartner = useRef<string | null | undefined>(undefined)
  const moveInput = useRef<MoveInput>({ x: 0, y: 0 })
  const command = useRef<PlayerCommand>({ seq: 0, kind: 'interact' })
  const timers = useRef<number[]>([])

  const accepted = optimisticAccepted || room.accepted
  const seen = useMemo(
    () => Array.from(new Set([...room.seen, ...localSeen])),
    [room.seen, localSeen],
  )
  const letterRead = room.letterRead || localLetterRead
  const proposalGazing = room.gazing
  const stargazing = proposalGazing || localGazing

  const others = useMemo(
    () => players.filter((p) => p.clientId !== clientId),
    [players, clientId],
  )
  const remotes = useMemo(() => others.filter((p) => p.inGarden), [others])
  const partner = remotes[0] ?? null

  const activeMemory = useMemo(
    () => MEMORIES.find((m) => m.id === activeMemoryId) ?? null,
    [activeMemoryId],
  )
  const prompt = useMemo(() => promptFor(nearSpot, accepted), [nearSpot, accepted])

  const inGarden = phase !== 'welcome' && phase !== 'lobby'
  const hudVisible = phase === 'garden'
  const paused = Boolean(
    activeMemoryId || promiseOpen || letterOpen || settingsOpen || memoriesOpen || proposalOpen,
  )

  const showToast = useCallback((text: string) => {
    setToast(text)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 5200)
  }, [])

  const sendCommand = useCallback((kind: PlayerCommand['kind']) => {
    command.current = { seq: command.current.seq + 1, kind }
  }, [])

  // Leave the shared garden when the tab closes (unmounts just expire after a few seconds)
  useEffect(() => {
    const onPageHide = () => leave()
    window.addEventListener('pagehide', onPageHide)
    return () => window.removeEventListener('pagehide', onPageHide)
  }, [leave])

  // Share our look while still in the lobby so the other walker can see us coming.
  // Debounced for typing, then refreshed like a heartbeat so presence never
  // expires while we sit in the lobby.
  useEffect(() => {
    if (phase !== 'lobby' || !live) return
    const announce = () => join(profile, false)
    const id = window.setTimeout(announce, 450)
    const beat = window.setInterval(announce, 8000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') announce()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(id)
      window.clearInterval(beat)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [phase, live, profile, join])

  // Keep our seat in the garden warm: re-announce after sleep, a dropped connection, or bfcache
  useEffect(() => {
    if (phase === 'welcome' || phase === 'lobby' || !live) return
    const announce = () => join(profile, true)
    announce()
    const id = window.setInterval(announce, 10000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') announce()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [phase, live, profile, join])

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id))
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      gardenAudio.stopAcceptanceSong()
    }
  }, [])

  // Keep the little music box in sync with the audio settings.
  useEffect(() => {
    gardenAudio.configure({
      sound: settings.sound,
      music: settings.music,
      volume: settings.volume / 100,
    })
  }, [phase, settings.sound, settings.music, settings.volume])

  const startSong = useCallback(() => {
    if (songStarted.current) return
    songStarted.current = true
    gardenAudio.playAcceptanceSong(PROPOSAL.song)
    setSongPlaying(true)
    window.setTimeout(() => {
      if (songStarted.current) setSongPlaying(gardenAudio.isAcceptanceSongPlaying())
    }, 700)
  }, [])

  // When she says yes, the song starts looping and never stops on its own
  useEffect(() => {
    if (accepted && inGarden) startSong()
  }, [accepted, inGarden, startSong])

  const toggleSong = useCallback(() => {
    if (!songStarted.current) {
      startSong()
      return
    }
    setSongPlaying(gardenAudio.toggleAcceptanceSong())
  }, [startSong])

  const exitStargazing = useCallback(() => {
    setLocalGazing(false)
    if (room.gazing) setGazing(false)
  }, [room.gazing, setGazing])

  const requestStargazing = useCallback(() => {
    setReactionsOpen(false)
    setMemoriesOpen(false)
    if (onDeck) setGazing(true)
    else setLocalGazing(true)
  }, [onDeck, setGazing])

  const handleEnter = useCallback(() => {
    gardenAudio.unlock()
    const preset = CHARACTERS.find((c) => c.id === profile.characterId) ?? CHARACTERS[0]
    const finalProfile: Profile = { ...profile, name: profile.name.trim() || preset.defaultName }
    setProfile(finalProfile)
    join(finalProfile, true, true)
    setPhase('loading')
    timers.current.push(
      window.setTimeout(() => setPhase('fading'), 1900),
      window.setTimeout(() => setPhase('garden'), 2650),
    )
  }, [join, profile])

  const handleNearSpot = useCallback((spot: NearSpot | null) => setNearSpot(spot), [])
  const handleDeckChange = useCallback((deck: boolean) => setOnDeck(deck), [])
  const handleLocalState = useCallback((state: LocalPlayerState) => sendState(state), [sendState])

  const openMemory = useCallback(
    (id: string) => {
      setMemoriesOpen(false)
      setSettingsOpen(false)
      setReactionsOpen(false)
      setLocalGazing(false)
      gardenAudio.chime()
      if (id === BENCH_LETTER.id) {
        setLetterOpen(true)
        setLocalLetterRead(true)
        markLetterRead()
        return
      }
      setActiveMemoryId(id)
      setLocalSeen((current) => (current.includes(id) ? current : [...current, id]))
      markSeen(id)
    },
    [markLetterRead, markSeen],
  )

  const closeMemory = useCallback(() => setActiveMemoryId(null), [])

  const openPromise = useCallback(() => {
    setMemoriesOpen(false)
    setPromiseOpen(true)
  }, [])

  const cycleMemory = useCallback(
    (dir: 1 | -1) => {
      if (!activeMemoryId) return
      const index = MEMORIES.findIndex((m) => m.id === activeMemoryId)
      if (index < 0) return
      const next = MEMORIES[(index + dir + MEMORIES.length) % MEMORIES.length]
      setActiveMemoryId(next.id)
      setLocalSeen((current) => (current.includes(next.id) ? current : [...current, next.id]))
      markSeen(next.id)
      gardenAudio.chime()
    },
    [activeMemoryId, markSeen],
  )

  const handleReact = useCallback(
    (kind: ReactionKind) => {
      reactionSeq.current += 1
      setReaction({ kind, seq: reactionSeq.current })
      setReactionsOpen(false)
      gardenAudio.pluck()
      sendReaction(kind)
    },
    [sendReaction],
  )

  const handleProposalOpen = useCallback(() => {
    if (!accepted) setProposalOpen(true)
  }, [accepted])

  const handleAccepted = useCallback(() => {
    setOptimisticAccepted(true)
    accept()
    startSong()
    reactionSeq.current += 1
    setReaction({ kind: 'dance', seq: reactionSeq.current })
    sendReaction('dance')
  }, [accept, sendReaction, startSong])

  // Closing the question (or the answer card) steps out of the shared sky; the song keeps looping
  const leaveProposal = useCallback(() => {
    setProposalOpen(false)
    setLocalGazing(false)
    if (room.gazing) setGazing(false)
  }, [room.gazing, setGazing])

  const closePromise = useCallback(() => setPromiseOpen(false), [])

  const closeLetter = useCallback(() => setLetterOpen(false), [])

  const handleLetterNext = useCallback(() => {
    setLetterOpen(false)
    showToast(LETTER_NEXT_HINT)
  }, [showToast])

  // "Replay Our Little World" — clears the shared state and walks back to the gate
  const handleReplay = useCallback(() => {
    setProposalOpen(false)
    setLocalGazing(false)
    setGazing(false)
    setOptimisticAccepted(false)
    setPromiseOpen(false)
    setLetterOpen(false)
    setActiveMemoryId(null)
    setLocalSeen([])
    setLocalLetterRead(false)
    songStarted.current = false
    gardenAudio.stopAcceptanceSong()
    setSongPlaying(false)
    resetProgress()
    sendCommand('respawn')
    showToast('A fresh walk through the garden, just for you ♡')
  }, [setGazing, resetProgress, sendCommand, showToast])

  useEffect(() => {
    if (!proposalGazing) setProposalOpen(false)
  }, [proposalGazing])

  useEffect(() => {
    if (phase !== 'garden') return
    const name = partner?.name ?? null
    if (prevPartner.current === undefined) {
      prevPartner.current = name
      return
    }
    if (name && prevPartner.current === null) showToast(`${name} joined you in the garden`)
    prevPartner.current = name
  }, [phase, partner, showToast])

  const patchSettings = useCallback(
    (patch: Partial<GardenSettings>) => setSettings((s) => ({ ...s, ...patch })),
    [],
  )

  const toggleMemories = useCallback(() => {
    setMemoriesOpen((open) => {
      const next = !open
      if (next) {
        setReactionsOpen(false)
        setSettingsOpen(false)
      }
      return next
    })
  }, [])

  const openSettings = useCallback(() => {
    setSettingsOpen(true)
    setMemoriesOpen(false)
    setReactionsOpen(false)
  }, [])

  // Garden keyboard shortcuts
  useEffect(() => {
    if (phase !== 'garden') return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      const key = e.key.toLowerCase()

      if (proposalOpen) return
      if (promiseOpen || letterOpen) {
        if (key === 'escape') {
          if (promiseOpen) closePromise()
          else closeLetter()
        }
        return
      }
      if (stargazing) {
        if (e.metaKey || e.ctrlKey || e.altKey) return
        e.preventDefault()
        exitStargazing()
        return
      }
      if (activeMemoryId) {
        if (key === 'escape') setActiveMemoryId(null)
        return
      }
      if (key === 'escape') {
        if (settingsOpen) setSettingsOpen(false)
        else if (memoriesOpen) setMemoriesOpen(false)
        else if (reactionsOpen) setReactionsOpen(false)
        else setSettingsOpen(true)
        return
      }
      if (settingsOpen || memoriesOpen) return

      if (key === 'e' && nearSpot) {
        sendCommand('interact')
      } else if (key === ' ' || key === 'spacebar') {
        e.preventDefault()
        sendCommand('jump')
      } else if (key === 't') {
        requestStargazing()
      } else if (key === 'v') {
        setSettings((s) => ({ ...s, camera: s.camera === 'eyes' ? 'shoulder' : 'eyes' }))
      } else if (key === 'h') {
        setReactionsOpen((open) => !open)
      } else if (key === 'm') {
        setSettings((s) => ({ ...s, sound: !s.sound }))
      } else if (key === 'f') {
        toggleFullscreen()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    phase,
    stargazing,
    proposalOpen,
    promiseOpen,
    letterOpen,
    activeMemoryId,
    settingsOpen,
    memoriesOpen,
    reactionsOpen,
    nearSpot,
    sendCommand,
    exitStargazing,
    requestStargazing,
    closePromise,
    closeLetter,
  ])

  const stargazeCaption = useMemo(() => {
    if (!stargazing) return null
    if (proposalGazing) {
      return accepted
        ? { title: 'Our sky, still glowing', detail: 'Press Esc or tap the sky to step back' }
        : {
            title: 'Look up — the sky is saying something…',
            detail: 'Press Esc or tap the sky to step back',
          }
    }
    return { title: 'Stargazing under the infinite sky', detail: 'Press Esc, tap, or move to exit' }
  }, [stargazing, proposalGazing, accepted])

  return (
    <main className="relative h-svh w-full overflow-hidden bg-ink text-foreground">
      {phase === 'welcome' && <WelcomeScreen onEnter={() => setPhase('lobby')} />}

      {phase === 'lobby' && (
        <LobbyScreen
          profile={profile}
          onChange={setProfile}
          onEnter={handleEnter}
          others={others}
          live={live}
        />
      )}

      {inGarden && (
        <GardenWorld
          profile={profile}
          settings={settings}
          night={night}
          stargazing={stargazing}
          proposalGazing={proposalGazing}
          accepted={accepted}
          remotes={remotes}
          reaction={reaction}
          paused={paused}
          celebrating={accepted}
          moveInput={moveInput}
          command={command}
          onNearSpot={handleNearSpot}
          onOpenMemory={openMemory}
          onRequestStargaze={requestStargazing}
          onProposalOpen={handleProposalOpen}
          onStargazingExit={exitStargazing}
          onDeckChange={handleDeckChange}
          onLocalState={handleLocalState}
        />
      )}

      {(phase === 'loading' || phase === 'fading') && <LoadingScreen fading={phase === 'fading'} />}

      {hudVisible && settings.hud && (
        <GardenHud
          settings={settings}
          night={night}
          stargazing={stargazing}
          proposalGazing={proposalGazing}
          stargazeCaption={stargazeCaption}
          reactionsOpen={reactionsOpen}
          prompt={paused ? null : prompt}
          onOpenMemories={toggleMemories}
          onToggleReactions={() => setReactionsOpen((open) => !open)}
          onReact={handleReact}
          onToggleSound={() => setSettings((s) => ({ ...s, sound: !s.sound }))}
          onToggleMusic={() => setSettings((s) => ({ ...s, music: !s.music }))}
          onToggleFullscreen={toggleFullscreen}
          onOpenSettings={openSettings}
          onToggleNight={() => setNight((n) => !n)}
          onToggleStargaze={stargazing ? exitStargazing : requestStargazing}
          onInteract={() => sendCommand('interact')}
          onJump={() => sendCommand('jump')}
          onExitStargazing={exitStargazing}
          moveInput={moveInput}
        />
      )}

      {hudVisible && settings.hud && !stargazing && !proposalOpen && (
        accepted ? (
          <SongChip playing={songPlaying} onToggle={toggleSong} />
        ) : (
          <WorldChip
            seenIds={seen}
            partnerName={partner?.name ?? null}
            onOpen={toggleMemories}
          />
        )
      )}

      {toast && !proposalOpen && <GardenToast text={toast} />}

      {memoriesOpen && phase === 'garden' && (
        <MemoriesPanel
          seen={seen}
          letterRead={letterRead}
          onSelect={(memory) => openMemory(memory.id)}
          onOpenPromise={openPromise}
          onClose={() => setMemoriesOpen(false)}
        />
      )}

      {settingsOpen && phase === 'garden' && (
        <SettingsDialog
          settings={settings}
          onChange={patchSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {activeMemory && (
        <MemoryModal
          memory={activeMemory}
          onClose={closeMemory}
          onPrev={() => cycleMemory(-1)}
          onNext={() => cycleMemory(1)}
        />
      )}

      {promiseOpen && phase === 'garden' && <PromiseDialog onClose={closePromise} />}

      {letterOpen && phase === 'garden' && (
        <LetterDialog onClose={closeLetter} onNext={handleLetterNext} />
      )}

      {proposalOpen && phase === 'garden' && (
        <ProposalDialog
          accepted={accepted}
          onAccepted={handleAccepted}
          onLater={leaveProposal}
          onReplay={handleReplay}
        />
      )}
    </main>
  )
}
