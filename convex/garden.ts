import { v } from 'convex/values'
import type { Id } from './_generated/dataModel'
import { mutation, query, type MutationCtx, type QueryCtx } from './_generated/server'
import { colorsValidator, modeValidator, reactionKindValidator } from './validators'

const STALE_MS = 15_000
const MEMORY_IDS = [
  'first-rain',
  'sunday-cafe',
  'seaside',
  'lantern-night',
  'midnight-kitchen',
  'ferris-wheel',
] as const
const ROOM_KEY_PATTERN = /^[a-z0-9-]{1,40}$/

function cleanKey(key: string) {
  const normalized = key.trim().toLowerCase()
  return ROOM_KEY_PATTERN.test(normalized) ? normalized : 'our-garden'
}

function clamp(n: number, min: number, max: number) {
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

function cleanText(text: string, max: number) {
  return text.replace(/\s+/g, ' ').trim().slice(0, max)
}

function cleanHex(color: string, fallback: string) {
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : fallback
}

function cleanColors(colors: {
  hair: string
  shirt: string
  pants: string
  shoes: string
}) {
  return {
    hair: cleanHex(colors.hair, '#1f1a17'),
    shirt: cleanHex(colors.shirt, '#f4f0ea'),
    pants: cleanHex(colors.pants, '#3c3f4c'),
    shoes: cleanHex(colors.shoes, '#2b2b2e'),
  }
}

async function findRoom(ctx: QueryCtx | MutationCtx, key: string) {
  return await ctx.db
    .query('rooms')
    .withIndex('by_key', (q) => q.eq('key', key))
    .unique()
}

async function findPlayer(ctx: QueryCtx | MutationCtx, roomId: Id<'rooms'>, clientId: string) {
  return await ctx.db
    .query('players')
    .withIndex('by_client', (q) => q.eq('roomId', roomId).eq('clientId', clientId))
    .unique()
}

export const roomState = query({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const room = await findRoom(ctx, cleanKey(args.key))
    if (!room) return null
    const now = Date.now()
    const players = await ctx.db
      .query('players')
      .withIndex('by_room', (q) => q.eq('roomId', room._id))
      .collect()
    return {
      room: {
        seen: room.seen,
        letterRead: room.letterRead,
        gazing: room.gazing,
        accepted: room.accepted,
      },
      players: players
        .filter((p) => now - p.lastSeen < STALE_MS)
        .map((p) => ({
          clientId: p.clientId,
          slot: p.slot,
          name: p.name,
          characterId: p.characterId,
          hairstyle: p.hairstyle,
          heightFactor: p.heightFactor,
          colors: p.colors,
          inGarden: p.inGarden,
          x: p.x,
          y: p.y,
          z: p.z,
          heading: p.heading,
          moving: p.moving,
          mode: p.mode,
          reactionKind: p.reactionKind ?? null,
          reactionAt: p.reactionAt ?? 0,
        })),
    }
  },
})

export const join = mutation({
  args: {
    key: v.string(),
    clientId: v.string(),
    slot: v.string(),
    name: v.string(),
    characterId: v.string(),
    hairstyle: v.string(),
    heightFactor: v.number(),
    colors: colorsValidator,
    inGarden: v.boolean(),
    /** True only when stepping into the garden from the lobby, never on heartbeats. */
    fresh: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const key = cleanKey(args.key)
    let room = await findRoom(ctx, key)
    if (!room) {
      const roomId = await ctx.db.insert('rooms', {
        key,
        seen: [],
        letterRead: false,
        gazing: false,
        accepted: false,
      })
      room = await ctx.db.get(roomId)
    }
    if (!room) return null

    const clientId = cleanText(args.clientId, 64)
    if (!clientId) return null

    const now = Date.now()
    const data = {
      slot: cleanText(args.slot, 16),
      name: cleanText(args.name, 18),
      characterId: cleanText(args.characterId, 24),
      hairstyle: args.hairstyle === 'long' ? 'long' : 'short',
      heightFactor: clamp(args.heightFactor, 0.75, 1.3),
      colors: cleanColors(args.colors),
      inGarden: args.inGarden,
      lastSeen: now,
    }

    const existing = await findPlayer(ctx, room._id, clientId)
    const roster = await ctx.db
      .query('players')
      .withIndex('by_room', (q) => q.eq('roomId', room._id))
      .collect()

    // Forget walkers whose tab closed or stopped reporting, so no leftover
    // copy of a walker is ever left standing where they used to be.
    for (const p of roster) {
      if (existing && p._id === existing._id) continue
      if (now - p.lastSeen >= STALE_MS) await ctx.db.delete(p._id)
    }

    const partnerWalking = roster.some(
      (p) => (!existing || p._id !== existing._id) && p.inGarden && now - p.lastSeen < STALE_MS,
    )

    // Stepping into an empty garden starts a brand-new journey every time.
    if (args.inGarden && args.fresh && !partnerWalking) {
      await ctx.db.patch(room._id, {
        seen: [],
        letterRead: false,
        gazing: false,
        accepted: false,
        acceptedAt: undefined,
      })
    }

    if (existing) {
      await ctx.db.patch(existing._id, data)
      return room._id
    }
    await ctx.db.insert('players', {
      roomId: room._id,
      clientId,
      ...data,
      x: 0,
      y: 0,
      z: 16.4,
      heading: Math.PI,
      moving: 0,
      mode: 'walk',
    })
    return room._id
  },
})

export const reset = mutation({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const room = await findRoom(ctx, cleanKey(args.key))
    if (!room) return
    await ctx.db.patch(room._id, {
      seen: [],
      letterRead: false,
      gazing: false,
      accepted: false,
      acceptedAt: undefined,
    })
  },
})

export const leave = mutation({
  args: { key: v.string(), clientId: v.string() },
  handler: async (ctx, args) => {
    const room = await findRoom(ctx, cleanKey(args.key))
    if (!room) return
    const player = await findPlayer(ctx, room._id, cleanText(args.clientId, 64))
    if (player) await ctx.db.delete(player._id)
  },
})

export const touch = mutation({
  args: { key: v.string(), clientId: v.string() },
  handler: async (ctx, args) => {
    const room = await findRoom(ctx, cleanKey(args.key))
    if (!room) return
    const player = await findPlayer(ctx, room._id, cleanText(args.clientId, 64))
    if (player) await ctx.db.patch(player._id, { lastSeen: Date.now() })
  },
})

export const move = mutation({
  args: {
    key: v.string(),
    clientId: v.string(),
    x: v.number(),
    y: v.number(),
    z: v.number(),
    heading: v.number(),
    moving: v.number(),
    mode: modeValidator,
  },
  handler: async (ctx, args) => {
    const room = await findRoom(ctx, cleanKey(args.key))
    if (!room) return
    const player = await findPlayer(ctx, room._id, cleanText(args.clientId, 64))
    if (!player) return
    await ctx.db.patch(player._id, {
      x: clamp(args.x, -34, 34),
      y: clamp(args.y, -1, 8),
      z: clamp(args.z, -34, 34),
      heading: clamp(args.heading, -Math.PI * 4, Math.PI * 4),
      moving: clamp(args.moving, 0, 1),
      mode: args.mode,
      lastSeen: Date.now(),
    })
  },
})

export const react = mutation({
  args: {
    key: v.string(),
    clientId: v.string(),
    kind: reactionKindValidator,
  },
  handler: async (ctx, args) => {
    const room = await findRoom(ctx, cleanKey(args.key))
    if (!room) return
    const player = await findPlayer(ctx, room._id, cleanText(args.clientId, 64))
    if (!player) return
    const now = Date.now()
    await ctx.db.patch(player._id, {
      reactionKind: args.kind,
      reactionAt: now,
      lastSeen: now,
    })
  },
})

export const markSeen = mutation({
  args: { key: v.string(), memoryId: v.string() },
  handler: async (ctx, args) => {
    if (!(MEMORY_IDS as readonly string[]).includes(args.memoryId)) return
    const room = await findRoom(ctx, cleanKey(args.key))
    if (!room) return
    if (room.seen.includes(args.memoryId)) return
    await ctx.db.patch(room._id, { seen: [...room.seen, args.memoryId] })
  },
})

export const markLetterRead = mutation({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const room = await findRoom(ctx, cleanKey(args.key))
    if (!room || room.letterRead) return
    await ctx.db.patch(room._id, { letterRead: true })
  },
})

export const setGazing = mutation({
  args: { key: v.string(), gazing: v.boolean() },
  handler: async (ctx, args) => {
    const room = await findRoom(ctx, cleanKey(args.key))
    if (!room || room.gazing === args.gazing) return
    await ctx.db.patch(room._id, { gazing: args.gazing })
  },
})

export const accept = mutation({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const room = await findRoom(ctx, cleanKey(args.key))
    if (!room || room.accepted) return
    await ctx.db.patch(room._id, { accepted: true, acceptedAt: Date.now() })
  },
})
