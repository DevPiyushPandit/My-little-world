'use client'

import { useState } from 'react'
import { ConvexProvider, ConvexReactClient } from 'convex/react'
import { GardenExperience } from './garden-experience'
import { SharedGardenProvider, SoloGardenProvider } from './garden-sync-providers'

/**
 * Public Convex deployment URL. The env var is set in local dev, but deployed
 * builds (and other environments that only receive the deploy key) do not
 * always get it, which would silently drop the app into solo mode. The
 * fallback keeps live sync on everywhere.
 */
const CONVEX_URL =
  process.env.NEXT_PUBLIC_CONVEX_URL || 'https://hearty-butterfly-491.convex.cloud'
const convex = CONVEX_URL ? new ConvexReactClient(CONVEX_URL) : null

/**
 * One identity per tab: refreshing keeps the same walker record (so no
 * duplicate is left behind), while a second tab is a second walker so two
 * people can share one browser to test the garden together.
 */
function clientIdForTab() {
  if (typeof window === 'undefined') return 'server'
  try {
    const stored = window.sessionStorage.getItem('garden-client-id')
    if (stored) return stored
    const id = `g-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`
    window.sessionStorage.setItem('garden-client-id', id)
    return id
  } catch {
    return `g-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`
  }
}

export function GardenApp({ roomKey }: { roomKey: string }) {
  const [clientId] = useState(clientIdForTab)

  if (!convex) {
    return (
      <SoloGardenProvider>
        <GardenExperience clientId={clientId} live={false} />
      </SoloGardenProvider>
    )
  }

  return (
    <ConvexProvider client={convex}>
      <SharedGardenProvider roomKey={roomKey} clientId={clientId}>
        <GardenExperience clientId={clientId} live />
      </SharedGardenProvider>
    </ConvexProvider>
  )
}
