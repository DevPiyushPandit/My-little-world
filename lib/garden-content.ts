/**
 * ─────────────────────────────────────────────────────────────
 *  EDIT YOUR LITTLE WORLD HERE
 * ─────────────────────────────────────────────────────────────
 *  Everything personal lives in this one file:
 *
 *   • GARDEN / WELCOME — name, welcome screen title, subtitle, quote, button
 *   • CHARACTERS        — the two walkers (Piyush & Anvi) and their default look
 *   • MEMORIES          — the six glowing photo frames in the garden.
 *                         Drop a photo into /public/photos and point `photo`
 *                         at it ("/photos/memory-1.jpg"). Keep the internal
 *                         `id`s unchanged — they are the memory slots.
 *                         • title / message / from: shown in the popup
 *                         • position: [x, z] where the frame stands
 *                         • facing: which way it looks (radians, 0 = +z)
 *   • PROMISE           — the promise card, open any time from the memories
 *                         panel. Nothing is locked behind a set order.
 *   • LETTER            — the personal letter waiting on the rose bench.
 *                         Sit on the bench to open it.
 *   • PROPOSAL          — the question in the sky above the sky deck, the YES
 *                         celebration, the calm NO screen and the NO button's
 *                         little hover messages.
 *                         • To change the song: point `song` at any .mp3 in
 *                           /public (default: /music/perfect.mp3).
 *   • SWATCHES          — color choices used by the character preview
 * ─────────────────────────────────────────────────────────────
 */

export type CharacterColors = {
  hair: string
  shirt: string
  pants: string
  shoes: string
}

export type HeightId = 'short' | 'average' | 'tall'
export type Hairstyle = 'short' | 'long'

export type CharacterPreset = {
  id: string
  label: string
  initial: string
  defaultName: string
  hairstyle: Hairstyle
  colors: CharacterColors
}

export type Profile = {
  characterId: string
  name: string
  height: HeightId
  colors: CharacterColors
}

export type Memory = {
  id: string
  title: string
  date: string
  /** Short description of where in the garden this memory rests. */
  spot: string
  kind: 'photo' | 'letter'
  /** Image inside /public, e.g. "/photos/memory-1.jpg". */
  photo: string
  message: string
  from: string
  /** Where the glowing frame stands in the 3D garden: [x, z]. */
  position: [number, number]
  /** Which way the frame faces, in radians (0 = towards +z / south). */
  facing: number
}

export type GardenSettings = {
  graphics: 'low' | 'balanced' | 'high'
  camera: 'shoulder' | 'eyes'
  fov: number
  sensitivity: number
  names: boolean
  hud: boolean
  sound: boolean
  music: boolean
  volume: number
}

export const DEFAULT_SETTINGS: GardenSettings = {
  graphics: 'balanced',
  camera: 'shoulder',
  fov: 75,
  sensitivity: 1,
  names: true,
  hud: true,
  sound: true,
  music: true,
  volume: 80,
}

export const GARDEN = {
  name: 'Somewhere With Anvi',
  dedication: 'Somewhere With Anvi',
  signature: 'Made by Piyush',
  welcome: 'Welcome in',
  lobbyTitle: 'Somewhere With Anvi',
  heading: 'Your look',
  enterLabel: 'Enter the garden',
  dragHint: 'Drag your character to turn 360°',
  nameHelper: 'This shows above your head.',
  inviteTitle: 'One link, two walkers',
  inviteBody: 'Share this same page with the other walker.',
  inviteCopy: 'Copy link',
  inviteCopied: 'Copied',
}

/** Screen one — the full-screen welcome. */
export const WELCOME = {
  title: 'Somewhere With Anvi 🌷',
  subtitle: 'A little world, made just for you.',
  quote: 'Some stories deserve their own little universe. So I made one for us.',
  button: 'Enter Our Little World ♡',
  note: 'Best with sound on · the music starts when you step in',
} as const

export const CHARACTERS: CharacterPreset[] = [
  {
    id: 'piyush',
    label: 'Piyush',
    initial: 'P',
    defaultName: 'Piyush',
    hairstyle: 'short',
    colors: { hair: '#1f1a17', shirt: '#f4f0ea', pants: '#3c3f4c', shoes: '#2b2b2e' },
  },
  {
    id: 'anvi',
    label: 'Anvi',
    initial: 'A',
    defaultName: 'Anvi',
    hairstyle: 'long',
    colors: { hair: '#1d1613', shirt: '#28242f', pants: '#33303d', shoes: '#1f1d24' },
  },
]

export const HEIGHTS: { id: HeightId; label: string; factor: number }[] = [
  { id: 'short', label: 'Short', factor: 0.9 },
  { id: 'average', label: 'Average', factor: 1 },
  { id: 'tall', label: 'Tall', factor: 1.1 },
]

export const COLOR_SLOTS: { key: keyof CharacterColors; label: string }[] = [
  { key: 'hair', label: 'Hair' },
  { key: 'shirt', label: 'Shirt' },
  { key: 'pants', label: 'Pants' },
  { key: 'shoes', label: 'Shoes' },
]

export const SWATCHES: { name: string; value: string }[] = [
  { name: 'Original Black', value: '#1a171c' },
  { name: 'Espresso', value: '#3a2a23' },
  { name: 'Chestnut Brown', value: '#6a452f' },
  { name: 'Warm Auburn', value: '#8b4a2f' },
  { name: 'Copper Bronze', value: '#ad6740' },
  { name: 'Honey Caramel', value: '#c9955b' },
  { name: 'Sunlit Blonde', value: '#e4bb7c' },
  { name: 'Platinum Silver', value: '#d5d2cf' },
  { name: 'Blossom Pink', value: '#f29cb4' },
  { name: 'Lavender Mist', value: '#b7a2d6' },
  { name: 'Ocean Wave', value: '#5f8ec2' },
]

/** The six memory stations. Ids are internal slots — keep them as they are. */
export const MEMORIES: Memory[] = [
  {
    id: 'first-rain',
    title: 'The First Hello',
    date: 'Chapter One',
    spot: 'by the garden gate',
    kind: 'photo',
    photo: '/photos/memory-1.jpg',
    message:
      'Who knew that one meeting would turn into so many little memories?\n\nStill glad our paths crossed!',
    from: 'Piyush',
    position: [-11.2, 2.4],
    facing: Math.PI / 2,
  },
  {
    id: 'sunday-cafe',
    title: 'Cheeku Being Cheeku',
    date: 'Chapter Two',
    spot: 'on the little bridge',
    kind: 'photo',
    photo: '/photos/memory-2.jpg',
    message: "A little cute, a little dramatic, a lot of mischief.\n\nThat's my Cheeku!",
    from: 'Piyush',
    position: [-6.3, -7.2],
    facing: 0.55,
  },
  {
    id: 'seaside',
    title: 'Miss Baddie Mode',
    date: 'Chapter Three',
    spot: 'between the lantern pillars',
    kind: 'photo',
    photo: '/photos/memory-3.jpg',
    message:
      "Sweet one moment, full baddie the next.\n\nNever know which version I'm getting!",
    from: 'Piyush',
    position: [6.9, 6.6],
    facing: -Math.PI / 2,
  },
  {
    id: 'lantern-night',
    title: 'Desi Girl Diaries',
    date: 'Chapter Four',
    spot: 'by the old oak',
    kind: 'photo',
    photo: '/photos/memory-4.jpg',
    message:
      'A little tradition, a little elegance, and a whole lot of Anvi magic!',
    from: 'Piyush',
    position: [2.4, -4.8],
    facing: 0.2,
  },
  {
    id: 'midnight-kitchen',
    title: 'My Favourite Notification',
    date: 'Chapter Five',
    spot: 'beside the pond',
    kind: 'photo',
    photo: '/photos/memory-5.jpg',
    message:
      'Random talks, silly jokes and endless conversations.\n\nSomehow, I never get bored!',
    from: 'Piyush',
    position: [-23.5, -7.5],
    facing: 1.26,
  },
  {
    id: 'ferris-wheel',
    title: 'A Little Piece of My World',
    date: 'Chapter Six',
    spot: 'under the blossom grove',
    kind: 'photo',
    photo: '/photos/memory-6.jpg',
    message:
      "Here's to more laughs, more memories and a beautiful year of knowing each other better, Cheeku! ❤️",
    from: 'Piyush',
    position: [14.6, 16.4],
    facing: -1.98,
  },
]

export type PromiseConfig = {
  eyebrow: string
  title: string
  intro: string
  button: string
  cardTitle: string
  paragraphs: string[]
  closeLabel: string
}

/** Open any time from the memories panel. */
export const PROMISE: PromiseConfig = {
  eyebrow: 'A little promise, for whenever you need it',
  title: 'A Little Promise For You 💗',
  intro: 'Some things are better said from the heart.',
  button: 'Read My Promise',
  cardTitle: 'A Promise I Want to Keep',
  paragraphs: [
    "I can't promise that every day will be perfect, but I can promise to be honest with you, respect you, listen to you, and appreciate even the little moments we share.",
    "I promise to never take your smile, your time, or your presence for granted. I'll support your dreams, respect your space, and always try to make you feel valued.",
    "I don't want to make a hundred unrealistic promises. I just want to make one that matters: I'll always try to be someone who brings happiness, comfort, and sincerity into your life.",
  ],
  closeLabel: 'Continue Exploring ♡',
}

export type LetterConfig = {
  eyebrow: string
  title: string
  intro: string
  button: string
  greeting: string
  paragraphs: string[]
  question: string
  signature: string
  nextLabel: string
}

/** The personal letter that waits on the rose bench by the pond. */
export const LETTER: LetterConfig = {
  eyebrow: 'On the rose bench',
  title: 'One Little Thing I Wanted To Tell You 💌',
  intro:
    "There's something I've wanted to say, and I thought this little world would be a nice place to say it.",
  button: 'Open My Letter',
  greeting: 'Hey Anvi,',
  paragraphs: [
    'I made this little world for you because I wanted to do something different to tell you something I\'ve been feeling.',
    'I genuinely love your company. Our random conversations, silly moments, little talks, and even the simplest interactions mean more to me than you probably realise. Somehow, talking to you makes ordinary days a little more special.',
    "I don't know what the future holds, but I'd really like to spend the next year getting to know you better, making memories, sharing laughs, supporting each other, and seeing where this little connection takes us.",
    "I won't promise perfection, but I promise honesty, respect, effort, and lots of little reasons to smile.",
    "So, Anvi, there's just one thing I want to ask...",
  ],
  question: 'Would you like to give us a chance? ❤️',
  signature: '– Piyush ♡',
  nextLabel: 'One More Thing, Up In The Sky',
}

/** Kept so the garden knows where the letter waits (asked for by the bench spot). */
export const BENCH_LETTER: Memory = {
  id: 'letter',
  title: LETTER.title,
  date: 'Today',
  spot: 'on the rose bench',
  kind: 'letter',
  photo: '/photos/memory-4.jpg',
  message: LETTER.intro,
  from: 'Piyush',
  position: [4.8, 9.6],
  facing: 1.86,
}

export type ProposalConfig = {
  /** Text on the banner that flies across the sky from the sky deck. */
  skyMessage: string
  /** Glowing sign on the little stage that only appears from up there. */
  stageSign: string
  eyebrow: string
  /** The big question in the popup. */
  title: string
  body: string
  yesLabel: string
  noLabel: string
  /** Little messages the NO button whispers when the pointer hovers it. */
  noHoverMessages: string[]
  acceptedTitle: string
  acceptedBody: string
  acceptedSignature: string
  replayLabel: string
  declinedTitle: string
  declinedBody: string
  declinedButton: string
  /** The song that plays once she says yes. Any .mp3 inside /public works. */
  song: string
  songTitle: string
  songArtist: string
}

export const PROPOSAL: ProposalConfig = {
  skyMessage: 'One more year, together?',
  stageSign: 'One more year, together?',
  eyebrow: 'One last thing, under the stars',
  title: 'One More Year, Together? 💗',
  body: 'Anvi, will you spend the next year with me, making memories, sharing smiles, and writing a little story of our own?',
  yesLabel: 'YES! 💗',
  noLabel: 'NO',
  noHoverMessages: [
    'Are you sure? 💕',
    'Think again 😳',
    'Pretty please? 🥺',
    'It was always you 🥹',
    'Last chance, promise 😌',
    'Yes is right there ♡',
  ],
  acceptedTitle: 'YOU JUST MADE MY YEAR! 🥹❤️',
  acceptedBody:
    "Here's to our little story, Anvi! More conversations, more laughter, more memories and a whole year of discovering the little things that make us smile.",
  acceptedSignature: '– Piyush ♡',
  replayLabel: 'Replay Our Little World',
  declinedTitle: "That's Okay, Anvi 🤍",
  declinedBody:
    "Thank you for being honest with me. No pressure, and I'll respect your feelings. I'm glad I got to know you, and I hope you always have reasons to smile.",
  declinedButton: 'Back to the Garden',
  song: '/music/perfect.mp3',
  songTitle: 'Perfect',
  songArtist: 'Ed Sheeran',
}

/** A gentle pointer after the letter — no order to follow, just somewhere to go. */
export const LETTER_NEXT_HINT =
  'Whenever you are ready: climb the treehouse ladder to the sky deck and look up.'

/** Where the walker steps into the garden. */
export const START_POSITION: [number, number] = [0, 16.4]
