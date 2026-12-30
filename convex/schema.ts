import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'
import { colorsValidator, modeValidator, reactionKindValidator } from './validators'

export default defineSchema({
  rooms: defineTable({
    key: v.string(),
    /** Memory ids that have been opened at least once, by either walker. */
    seen: v.array(v.string()),
    letterRead: v.boolean(),
    /** True while the walkers are gazing at the proposal sky together. */
    gazing: v.boolean(),
    accepted: v.boolean(),
    acceptedAt: v.optional(v.number()),
  }).index('by_key', ['key']),

  players: defineTable({
    roomId: v.id('rooms'),
    clientId: v.string(),
    slot: v.string(),
    name: v.string(),
    characterId: v.string(),
    hairstyle: v.string(),
    heightFactor: v.number(),
    colors: colorsValidator,
    inGarden: v.boolean(),
    x: v.number(),
    y: v.number(),
    z: v.number(),
    heading: v.number(),
    moving: v.number(),
    mode: modeValidator,
    reactionKind: v.optional(reactionKindValidator),
    reactionAt: v.optional(v.number()),
    lastSeen: v.number(),
  })
    .index('by_room', ['roomId'])
    .index('by_client', ['roomId', 'clientId']),
})
