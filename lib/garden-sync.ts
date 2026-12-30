import { createContext, useContext } from 'react'
import type { CharacterColors, Hairstyle, Profile } from './garden-content'

export type ReactionKind = 'wave' | 'agree' | 'kiss' | 'dance'
export type PlayerMode = 'walk' | 'sitting' | 'climbing' | 'platform'

export type LocalPlayerState = {
  x: number
  y: number
  z: number
  heading: number
  moving: number
  mode: PlayerMode
}

export type RemotePlayer = {
  clientId: string
  slot: string
  name: string
  characterId: string
  hairstyle: Hairstyle
  heightFactor: number
  colors: CharacterColors
  inGarden: boolean
  x: number
  y: number
  z: number
  heading: number
  moving: number
  mode: PlayerMode
  reactionKind: ReactionKind | null
  reactionAt: number
}

export type SharedRoom = {
  seen: string[]
  letterRead: boolean
  gazing: boolean
  accepted: boolean
}

export const EMPTY_ROOM: SharedRoom = {
  seen: [],
  letterRead: false,
  gazing: false,
  accepted: false,
}

export type GardenSync = {
  mode: 'live' | 'solo'
  room: SharedRoom
  players: RemotePlayer[]
  join: (profile: Profile, inGarden: boolean, fresh?: boolean) => void
  leave: () => void
  sendState: (state: LocalPlayerState) => void
  sendReaction: (kind: ReactionKind) => void
  markSeen: (memoryId: string) => void
  markLetterRead: () => void
  setGazing: (gazing: boolean) => void
  accept: () => void
  /** Clears the shared journey so the walk can begin again from zero. */
  resetProgress: () => void
}

export const GardenSyncContext = createContext<GardenSync | null>(null)

export function useGardenSync() {
  const value = useContext(GardenSyncContext)
  if (!value) throw new Error('useGardenSync must be used inside a garden sync provider')
  return value
}
