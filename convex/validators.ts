import { v } from 'convex/values'

export const colorsValidator = v.object({
  hair: v.string(),
  shirt: v.string(),
  pants: v.string(),
  shoes: v.string(),
})

export const modeValidator = v.union(
  v.literal('walk'),
  v.literal('sitting'),
  v.literal('climbing'),
  v.literal('platform'),
)

export const reactionKindValidator = v.union(
  v.literal('wave'),
  v.literal('agree'),
  v.literal('kiss'),
  v.literal('dance'),
)
