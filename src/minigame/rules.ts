/**
 * 미니게임 규칙 — 10스테이지 풍선 팡팡 & 5단계 성장 강아지 키우기.
 *
 * 순수 로직만 둔다. 화면 그리기와 타이머는 ui/apps 계층이 맡는다.
 */
import type { Rng } from '../engine/rng'

export type PetAccessory = 'none' | 'ribbon' | 'scarf' | 'flower' | 'crown'

export type PetWish = 'feed' | 'bath' | 'play' | 'sleep' | 'trick'

export type PetSave = {
  stage: number // 0..4 (아기 -> 왕실 수호견)
  exp: number
  hunger: number
  clean: number
  happy: number
  energy: number
  accessory: PetAccessory
  cares: number
}

export type MinigameProgress = {
  balloonBest: number
  /** 해금된 최고 스테이지 (1..10) */
  balloonUnlocked: number
  /** 스테이지별 최고 별점 (1..3) */
  balloonStars: Record<number, number>
  petCares: number
  pet: PetSave
}

export function defaultPetSave(): PetSave {
  return {
    stage: 0,
    exp: 0,
    hunger: 65,
    clean: 70,
    happy: 65,
    energy: 85,
    accessory: 'none',
    cares: 0,
  }
}

function clamp100(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)))
}

const VALID_ACC: readonly PetAccessory[] = ['none', 'ribbon', 'scarf', 'flower', 'crown']

export function sanitizePetSave(v: unknown, fallbackCares = 0): PetSave {
  const o = (v ?? {}) as Partial<PetSave>
  const def = defaultPetSave()
  const stage = Number.isFinite(Number(o.stage)) ? Math.max(0, Math.min(PET_STAGES.length - 1, Math.floor(Number(o.stage)))) : def.stage
  const exp = Number.isFinite(Number(o.exp)) && Number(o.exp) >= 0 ? Math.floor(Number(o.exp)) : def.exp
  const cares = Number.isFinite(Number(o.cares)) && Number(o.cares) >= 0 ? Math.floor(Number(o.cares)) : fallbackCares
  const accessory: PetAccessory = VALID_ACC.includes(o.accessory as PetAccessory) ? (o.accessory as PetAccessory) : 'none'
  return {
    stage,
    exp,
    hunger: Number.isFinite(Number(o.hunger)) ? clamp100(Number(o.hunger)) : def.hunger,
    clean: Number.isFinite(Number(o.clean)) ? clamp100(Number(o.clean)) : def.clean,
    happy: Number.isFinite(Number(o.happy)) ? clamp100(Number(o.happy)) : def.happy,
    energy: Number.isFinite(Number(o.energy)) ? clamp100(Number(o.energy)) : def.energy,
    accessory,
    cares,
  }
}

export function sanitizeMinigame(v: unknown): MinigameProgress {
  const o = (v ?? {}) as Partial<MinigameProgress>
  const b = Number(o.balloonBest)
  const p = Number(o.petCares)
  const u = Number(o.balloonUnlocked)
  const stars: Record<number, number> = {}
  if (o.balloonStars && typeof o.balloonStars === 'object') {
    for (const [k, val] of Object.entries(o.balloonStars)) {
      const idx = Number(k)
      const st = Number(val)
      if (Number.isInteger(idx) && idx >= 1 && idx <= BALLOON_STAGES.length && Number.isFinite(st)) {
        stars[idx] = Math.max(1, Math.min(3, Math.floor(st)))
      }
    }
  }
  const petCares = Number.isFinite(p) && p > 0 ? Math.floor(p) : 0
  return {
    balloonBest: Number.isFinite(b) && b > 0 ? Math.floor(b) : 0,
    balloonUnlocked: Number.isFinite(u) ? Math.max(1, Math.min(BALLOON_STAGES.length, Math.floor(u))) : 1,
    balloonStars: stars,
    petCares,
    pet: sanitizePetSave(o.pet, petCares),
  }
}

// ── 풍선 팡팡 (10 스테이지) ────────────────────────────────────

export const PLAY_LEFT = 34
export const PLAY_RIGHT = 326
export const PLAY_TOP = 96
export const PLAY_BOTTOM = 560

export type BalloonStage = {
  stage: number
  name: string
  emoji: string
  target: number
  durationMs: number
  spawnMs: number
  speedMul: number
  maxOnScreen: number
  sky: 'mint' | 'pink' | 'sunset' | 'lavender'
}

export const BALLOON_STAGES: readonly BalloonStage[] = [
  { stage: 1, name: '아침 구름', emoji: '☁️', target: 10, durationMs: 25_000, spawnMs: 740, speedMul: 0.9, maxOnScreen: 7, sky: 'mint' },
  { stage: 2, name: '솜사탕 하늘', emoji: '🍬', target: 14, durationMs: 26_000, spawnMs: 660, speedMul: 1.0, maxOnScreen: 8, sky: 'pink' },
  { stage: 3, name: '딸기 정원', emoji: '🍓', target: 18, durationMs: 28_000, spawnMs: 600, speedMul: 1.08, maxOnScreen: 8, sky: 'sunset' },
  { stage: 4, name: '무지개 다리', emoji: '🌈', target: 22, durationMs: 28_000, spawnMs: 540, speedMul: 1.15, maxOnScreen: 9, sky: 'mint' },
  { stage: 5, name: '별빛 호수', emoji: '🌟', target: 26, durationMs: 30_000, spawnMs: 500, speedMul: 1.22, maxOnScreen: 9, sky: 'lavender' },
  { stage: 6, name: '요정 숲', emoji: '🦋', target: 30, durationMs: 30_000, spawnMs: 460, speedMul: 1.28, maxOnScreen: 10, sky: 'mint' },
  { stage: 7, name: '마법 성', emoji: '🏰', target: 34, durationMs: 32_000, spawnMs: 430, speedMul: 1.34, maxOnScreen: 10, sky: 'pink' },
  { stage: 8, name: '은하수 여행', emoji: '🌌', target: 38, durationMs: 32_000, spawnMs: 400, speedMul: 1.4, maxOnScreen: 11, sky: 'lavender' },
  { stage: 9, name: '보석 축제', emoji: '💎', target: 42, durationMs: 34_000, spawnMs: 370, speedMul: 1.46, maxOnScreen: 11, sky: 'sunset' },
  { stage: 10, name: '왕국 피날레', emoji: '👑', target: 48, durationMs: 36_000, spawnMs: 340, speedMul: 1.54, maxOnScreen: 12, sky: 'pink' },
]

export function stageSpec(stage: number): BalloonStage {
  const idx = Math.max(0, Math.min(BALLOON_STAGES.length - 1, stage - 1))
  return BALLOON_STAGES[idx]!
}

export type BalloonKind = 'normal' | 'heart' | 'star' | 'rainbow'

export type Balloon = {
  id: number
  x: number
  y: number
  r: number
  vy: number
  swayPhase: number
  swayAmp: number
  kind: BalloonKind
  color: string
}

const BALLOON_COLORS = ['#ff8fc0', '#9fd8ff', '#b48ae0', '#7fe3d4', '#ffd76a', '#ffb199'] as const

export function balloonPoints(kind: BalloonKind): number {
  if (kind === 'rainbow') return 3
  if (kind === 'star') return 3
  if (kind === 'heart') return 2
  return 1
}

export function spawnBalloon(id: number, rng: Rng, speedMul = 1): Balloon {
  const roll = rng.next()
  const kind: BalloonKind =
    roll < 0.08 ? 'rainbow' : roll < 0.22 ? 'star' : roll < 0.42 ? 'heart' : 'normal'
  const r = kind === 'rainbow' ? 25 : kind === 'star' ? 23 : kind === 'heart' ? 25 : 27
  const x = PLAY_LEFT + r + rng.next() * (PLAY_RIGHT - PLAY_LEFT - r * 2)
  const baseVy = kind === 'star' ? 102 : kind === 'rainbow' ? 96 : kind === 'heart' ? 86 : 70
  const vy = (baseVy + rng.next() * 26) * speedMul
  const color =
    kind === 'rainbow'
      ? '#ff9be2'
      : kind === 'star'
        ? '#ffd54a'
        : kind === 'heart'
          ? '#ff6fa5'
          : rng.pick(BALLOON_COLORS)
  return {
    id,
    x,
    y: PLAY_BOTTOM + r + 10,
    r,
    vy,
    swayPhase: rng.next() * Math.PI * 2,
    swayAmp: 12 + rng.next() * 14,
    kind,
    color,
  }
}

export function stepBalloons(list: readonly Balloon[], dtMs: number): Balloon[] {
  const dt = dtMs / 1000
  const out: Balloon[] = []
  for (const b of list) {
    const ny = b.y - b.vy * dt
    const nphase = b.swayPhase + dt * 2.4
    const nx = Math.max(PLAY_LEFT + b.r, Math.min(PLAY_RIGHT - b.r, b.x + Math.sin(nphase) * b.swayAmp * dt))
    if (ny + b.r >= PLAY_TOP - 24) {
      out.push({ ...b, x: nx, y: ny, swayPhase: nphase })
    }
  }
  return out
}

/** 위에서부터 맞힌 풍선 인덱스를 찾는다 */
export function hitBalloon(list: readonly Balloon[], px: number, py: number): number {
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i]!
    const dx = px - b.x
    const dy = (py - b.y) * 0.88
    if (dx * dx + dy * dy <= (b.r + 8) * (b.r + 8)) return i
  }
  return -1
}

/** 무지개 풍선을 터뜨리면 반경 안의 주변 풍선도 같이 터진다 */
export function popBalloonAt(
  list: readonly Balloon[],
  index: number,
): { remaining: Balloon[]; popped: Balloon[] } {
  const target = list[index]
  if (!target) return { remaining: [...list], popped: [] }
  if (target.kind !== 'rainbow') {
    return {
      remaining: list.filter((_, i) => i !== index),
      popped: [target],
    }
  }
  const popped: Balloon[] = []
  const remaining: Balloon[] = []
  for (let i = 0; i < list.length; i++) {
    const b = list[i]!
    const dx = b.x - target.x
    const dy = b.y - target.y
    if (i === index || dx * dx + dy * dy <= 120 * 120) popped.push(b)
    else remaining.push(b)
  }
  return { remaining, popped }
}

export function stageStars(cleared: boolean, remainMs: number, durationMs: number): number {
  if (!cleared) return 0
  const ratio = remainMs / durationMs
  if (ratio >= 0.35) return 3
  if (ratio >= 0.15) return 2
  return 1
}

// ── 강아지 키우기 (5단계 성장 · 15분+ 장기 육성) ────────────────

export type PetStageSpec = {
  stage: number
  title: string
  subtitle: string
  emoji: string
  scale: number
  /** 다음 단계로 자라는 데 필요한 경험치 (마지막 단계는 0) */
  needExp: number
  unlockAcc: PetAccessory
}

export const PET_STAGES: readonly PetStageSpec[] = [
  { stage: 0, title: 'Lv.1 아기 강아지', subtitle: '갓 태어난 작은 멍뭉이', emoji: '🍼', scale: 0.66, needExp: 120, unlockAcc: 'none' },
  { stage: 1, title: 'Lv.2 꼬마 강아지', subtitle: '호기심 많은 장난꾸러기', emoji: '🎀', scale: 0.78, needExp: 240, unlockAcc: 'ribbon' },
  { stage: 2, title: 'Lv.3 씩씩 강아지', subtitle: '재주를 배우는 똑똑이', emoji: '🧣', scale: 0.90, needExp: 380, unlockAcc: 'scarf' },
  { stage: 3, title: 'Lv.4 공주 강아지', subtitle: '우아하고 다정한 단짝', emoji: '🌸', scale: 1.02, needExp: 540, unlockAcc: 'flower' },
  { stage: 4, title: 'Lv.5 왕실 수호견', subtitle: '황금 왕관을 쓴 전설의 친구', emoji: '👑', scale: 1.12, needExp: 0, unlockAcc: 'crown' },
]

export function petStageSpec(stage: number): PetStageSpec {
  const idx = Math.max(0, Math.min(PET_STAGES.length - 1, stage))
  return PET_STAGES[idx]!
}

export function unlockedAccessories(stage: number): PetAccessory[] {
  return PET_STAGES.filter((s) => s.stage <= stage).map((s) => s.unlockAcc)
}

export type PetMood = 'idle' | 'eat' | 'bath' | 'play' | 'sleep' | 'trick' | 'love' | 'levelup'
export type PetAction = 'feed' | 'bath' | 'play' | 'sleep' | 'trick' | 'dress' | 'pet'

export type PetState = PetSave & {
  mood: PetMood
  moodMs: number
  wish: PetWish
  trickName: string
}

export const PET_WISH_TEXT: Record<PetWish, string> = {
  feed: '배가 꼬르륵~ 맛있는 밥 주세요!',
  bath: '거품 목욕하고 반짝이고 싶어요!',
  play: '신나는 공놀이 같이 해요!',
  sleep: '하암~ 포근하게 낮잠 자고 싶어요!',
  trick: '재주 연습해서 칭찬받고 싶어요!',
}

export function hydratePet(save: PetSave, wish: PetWish = 'feed'): PetState {
  return {
    ...save,
    mood: 'idle',
    moodMs: 0,
    wish,
    trickName: '',
  }
}

export function toPetSave(p: PetState): PetSave {
  return {
    stage: p.stage,
    exp: p.exp,
    hunger: p.hunger,
    clean: p.clean,
    happy: p.happy,
    energy: p.energy,
    accessory: p.accessory,
    cares: p.cares,
  }
}

/** 시간이 흐르며 배고픔·청결·즐거움·기운이 서서히 변한다 */
export function decayPet(p: PetState, dtMs: number): PetState {
  const s = dtMs / 1000
  // 약 2~3분마다 돌봄이 자연스럽게 필요해지는 완만한 속도
  const hunger = Math.max(10, p.hunger - s * 0.55)
  const clean = Math.max(10, p.clean - s * 0.38)
  const happy = Math.max(10, p.happy - s * 0.45)
  const energy =
    p.mood === 'sleep'
      ? Math.min(100, p.energy + s * 6)
      : Math.max(10, p.energy - s * 0.25)
  return { ...p, hunger, clean, happy, energy }
}

export function pickNextWish(p: PetState, rng: Rng): PetWish {
  if (p.energy < 35) return 'sleep'
  if (p.hunger < 45) return 'feed'
  if (p.clean < 45) return 'bath'
  if (p.happy < 45) return 'play'
  return rng.pick(['feed', 'bath', 'play', 'sleep', 'trick'] as const)
}

const TRICKS = ['앉아! 🐾', '손! ✋', '빙글빙글! 🌀', '점프! ⭐', '빵야! 💥'] as const

export function applyPetAction(
  p: PetState,
  action: PetAction,
  rng: Rng,
): { next: PetState; leveledUp: boolean; wishMatched: boolean; gainedExp: number } {
  let { stage, exp, hunger, clean, happy, energy, accessory, cares, wish, trickName } = p
  let mood: PetMood = 'idle'
  let gainedExp = 0

  if (action === 'dress') {
    const list = unlockedAccessories(stage)
    const idx = list.indexOf(accessory)
    accessory = list[(idx + 1) % list.length]!
    mood = 'love'
    return {
      next: { ...p, accessory, mood, moodMs: 900 },
      leveledUp: false,
      wishMatched: false,
      gainedExp: 0,
    }
  }

  const wishMatched = action === wish

  if (action === 'feed') {
    hunger = clamp100(hunger + 28)
    happy = clamp100(happy + 8)
    energy = clamp100(energy + 5)
    gainedExp = 14
    mood = 'eat'
  } else if (action === 'bath') {
    clean = clamp100(clean + 32)
    happy = clamp100(happy + 10)
    gainedExp = 14
    mood = 'bath'
  } else if (action === 'play') {
    happy = clamp100(happy + 30)
    hunger = clamp100(hunger - 8)
    energy = clamp100(energy - 12)
    gainedExp = 16
    mood = 'play'
  } else if (action === 'sleep') {
    energy = clamp100(energy + 38)
    happy = clamp100(happy + 6)
    gainedExp = 12
    mood = 'sleep'
  } else if (action === 'trick') {
    happy = clamp100(happy + 18)
    energy = clamp100(energy - 14)
    hunger = clamp100(hunger - 6)
    gainedExp = 22
    mood = 'trick'
    trickName = rng.pick(TRICKS)
  } else {
    // pet (직접 쓰다듬기)
    happy = clamp100(happy + 12)
    gainedExp = 6
    mood = 'love'
  }

  if (wishMatched) {
    gainedExp = Math.round(gainedExp * 1.8)
    happy = clamp100(happy + 12)
  }

  exp += gainedExp
  cares += 1

  let leveledUp = false
  const spec = petStageSpec(stage)
  if (spec.needExp > 0 && exp >= spec.needExp && stage < PET_STAGES.length - 1) {
    exp -= spec.needExp
    stage += 1
    leveledUp = true
    mood = 'levelup'
    accessory = petStageSpec(stage).unlockAcc
  }

  const nextState: PetState = {
    stage,
    exp,
    hunger,
    clean,
    happy,
    energy,
    accessory,
    cares,
    mood,
    moodMs: mood === 'levelup' ? 2600 : mood === 'sleep' ? 1800 : 1200,
    wish: wishMatched ? pickNextWish({ ...p, hunger, clean, happy, energy }, rng) : wish,
    trickName,
  }
  return { next: nextState, leveledUp, wishMatched, gainedExp }
}
