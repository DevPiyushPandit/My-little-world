'use client'

import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { CHARACTERS, HEIGHTS, type Profile } from '@/lib/garden-content'
import {
  EMPTY_ROOM,
  GardenSyncContext,
  type GardenSync,
  type LocalPlayerState,
  type ReactionKind,
  type RemotePlayer,
  type SharedRoom,
} from '@/lib/garden-sync'

function profileArgs(profile: Profile, inGarden: boolean) {
  const preset = CHARACTERS.find((c) => c.id === profile.characterId) ?? CHARACTERS[0]
  const height = HEIGHTS.find((h) => h.id === profile.height) ?? HEIGHTS[1]
  return {
    slot: preset.id,
    name: profile.name.trim() || preset.defaultName,
    characterId: preset.id,
    hairstyle: preset.hairstyle,
    heightFactor: height.factor,
    colors: { ...profile.colors },
    inGarden,
  }
}

function quiet(promise: Promise<unknown> | undefined) {
  promise?.catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error)
    console.log('[v0] garden sync call failed:', message)
  })
}

export function SharedGardenProvider({
  roomKey,
  clientId,
  children,
}: {
  roomKey: string
  clientId: string
  children: ReactNode
}) {
  const state = useQuery(api.garden.roomState, { key: roomKey })
  const joinMutation = useMutation(api.garden.join)
  const leaveMutation = useMutation(api.garden.leave)
  const moveMutation = useMutation(api.garden.move)
  const reactMutation = useMutation(api.garden.react)
  const markSeenMutation = useMutation(api.garden.markSeen)
  const markLetterReadMutation = useMutation(api.garden.markLetterRead)
  const setGazingMutation = useMutation(api.garden.setGazing)
  const acceptMutation = useMutation(api.garden.accept)
  const resetMutation = useMutation(api.garden.reset)

  const actions = useMemo(
    () => ({
      join: (profile: Profile, inGarden: boolean, fresh?: boolean) =>
        quiet(
          joinMutation({
            key: roomKey,
            clientId,
            ...profileArgs(profile, inGarden),
            fresh: Boolean(fresh),
          }),
        ),
      leave: () => quiet(leaveMutation({ key: roomKey, clientId })),
      sendState: (player: LocalPlayerState) =>
        quiet(moveMutation({ key: roomKey, clientId, ...player })),
      sendReaction: (kind: ReactionKind) => quiet(reactMutation({ key: roomKey, clientId, kind })),
      markSeen: (memoryId: string) => quiet(markSeenMutation({ key: roomKey, memoryId })),
      markLetterRead: () => quiet(markLetterReadMutation({ key: roomKey })),
      setGazing: (gazing: boolean) => quiet(setGazingMutation({ key: roomKey, gazing })),
      accept: () => quiet(acceptMutation({ key: roomKey })),
      resetProgress: () => quiet(resetMutation({ key: roomKey })),
    }),
    [
      roomKey,
      clientId,
      joinMutation,
      leaveMutation,
      moveMutation,
      reactMutation,
      markSeenMutation,
      markLetterReadMutation,
      setGazingMutation,
      acceptMutation,
      resetMutation,
    ],
  )

  const value = useMemo<GardenSync>(
    () => ({
      mode: 'live',
      room: state?.room ? (state.room as SharedRoom) : EMPTY_ROOM,
      players: (state?.players ?? []) as RemotePlayer[],
      ...actions,
    }),
    [state, actions],
  )

  return <GardenSyncContext.Provider value={value}>{children}</GardenSyncContext.Provider>
}

export function SoloGardenProvider({ children }: { children: ReactNode }) {
  const [room, setRoom] = useState<SharedRoom>(EMPTY_ROOM)

  const join = useCallback(() => {}, [])
  const leave = useCallback(() => {}, [])
  const sendState = useCallback(() => {}, [])
  const sendReaction = useCallback(() => {}, [])
  const markSeen = useCallback(
    (memoryId: string) =>
      setRoom((current) =>
        current.seen.includes(memoryId)
          ? current
          : { ...current, seen: [...current.seen, memoryId] },
      ),
    [],
  )
  const markLetterRead = useCallback(
    () => setRoom((current) => (current.letterRead ? current : { ...current, letterRead: true })),
    [],
  )
  const setGazing = useCallback(
    (gazing: boolean) => setRoom((current) => (current.gazing === gazing ? current : { ...current, gazing })),
    [],
  )
  const accept = useCallback(
    () => setRoom((current) => (current.accepted ? current : { ...current, accepted: true })),
    [],
  )
  const resetProgress = useCallback(() => setRoom(EMPTY_ROOM), [])

  const value = useMemo<GardenSync>(
    () => ({
      mode: 'solo',
      room,
      players: [],
      join,
      leave,
      sendState,
      sendReaction,
      markSeen,
      markLetterRead,
      setGazing,
      accept,
      resetProgress,
    }),
    [
      room,
      join,
      leave,
      sendState,
      sendReaction,
      markSeen,
      markLetterRead,
      setGazing,
      accept,
      resetProgress,
    ],
  )

  return <GardenSyncContext.Provider value={value}>{children}</GardenSyncContext.Provider>
}
