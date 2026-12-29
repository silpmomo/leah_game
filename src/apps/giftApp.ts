/**
 * 3단계 — 광고 없는 오늘의 선물 & 행운 룰렛 앱.
 */
import type { Audio } from '../core/audio'
import { BACKDROPS } from '../doll/backdrop'
import { randomOutfit, type Outfit } from '../doll/outfit'
import { createRng } from '../engine/rng'
import { burst, stepParticles, type Particle } from '../engine/particles'
import { drawParticles } from '../render/effects'
import { backHit } from '../render/ui'
import { isFull, place } from '../room/rules'
import {
  WHEEL_SLOTS,
  canClaimDaily,
  canSpin,
  claimDaily,
  consumeSpin,
  refreshSpins,
  todayKey,
  wheelAngleFor,
  wheelSlotById,
  type WheelSlot,
} from '../gift/rules'
import { drawGiftScreen, giftHit } from '../ui/giftScreen'
import type { Store } from './store'
import type { GameApp } from './types'

/** 룰렛이 도는 시간(초) */
const SPIN_SEC = 3.2

export function createGiftApp(store: Store, audio: Audio, seed = Date.now()): GameApp {
  const rng = createRng(seed)
  let particles: Particle[] = []

  let wheelAngle = 0
  let spinFrom = 0
  let spinTo = 0
  let spinT = 0
  let spinning = false
  /** 룰렛에서 나온 코디 — '입어 보기'를 눌러야 갈아입는다 */
  let offer: Outfit | null = null
  let banner: string | null = null
  let bannerEmoji = '🎁'

  function applyWheelReward(slot: WheelSlot): void {
    const cur = store.gift()
    bannerEmoji = slot.emoji
    if (slot.kind === 'stars') {
      store.setGift({ ...cur, stars: cur.stars + 3 })
      banner = '반짝 보물 별 3개를 받았어요!'
    } else if (slot.kind === 'outfit') {
      offer = randomOutfit(rng, store.extraItems())
      banner = '깜짝 코디가 나왔어요!'
    } else if (slot.kind === 'backdrop') {
      const b = rng.pick(BACKDROPS)
      store.setBackdrop(b.id)
      banner = `${b.name} 배경 여행권을 받았어요!`
    } else if (isFull(store.room())) {
      store.setGift({ ...cur, stars: cur.stars + 3 })
      banner = '방이 가득 차서 별 3개로 받았어요!'
      bannerEmoji = '⭐'
    } else {
      const x = 90 + Math.round(rng.next() * 180)
      const y = 260 + Math.round(rng.next() * 100)
      const nextRoom = place(store.room(), slot.kind, x, y)
      store.setRoom(nextRoom)
      banner = `공주 방에 ${slot.label} 선물이 도착했어요!`
    }
    audio.play('cheer')
    particles = [...particles, ...burst(rng, 180, 360, 26)]
  }

  /** 정해 둔 룰렛 선물을 준다. 이미 줬으면 아무 일도 없다 */
  function settleSpin(): void {
    spinning = false
    const { pendingSpin, ...rest } = store.gift()
    const slot = wheelSlotById(pendingSpin)
    if (!slot) return
    store.setGift(rest)
    applyWheelReward(slot)
  }

  return {
    screen: () => (spinning ? 'spinning' : 'gift'),

    enter(): void {
      const today = todayKey()
      const refreshed = refreshSpins(store.gift(), today)
      if (refreshed !== store.gift()) store.setGift(refreshed)
      particles = []
      settleSpin()
    },

    update(dt: number): void {
      particles = stepParticles(particles, dt)
      if (!spinning) return
      spinT = Math.min(1, spinT + dt / SPIN_SEC)
      wheelAngle = spinFrom + (spinTo - spinFrom) * (1 - (1 - spinT) ** 3)
      if (spinT >= 1) settleSpin()
    },

    render(ctx): void {
      const today = todayKey()
      const state = refreshSpins(store.gift(), today)
      drawGiftScreen(ctx, {
        state,
        today,
        wheelAngle,
        spinning,
        banner,
        bannerEmoji,
        canWear: offer !== null,
        muted: audio.muted(),
        stickers: store.stickerCount(),
      })
      drawParticles(ctx, particles)
    },

    pointerDown(px: number, py: number): 'hub' | null {
      if (backHit(px, py)) {
        audio.play('tap')
        settleSpin()
        return 'hub'
      }
      const act = giftHit(px, py)
      const today = todayKey()
      if (act === 'wear') {
        if (!offer) return null
        store.setOutfit(offer)
        offer = null
        banner = '깜짝 공주 코디로 갈아입었어요!'
        bannerEmoji = '👗'
        audio.play('wear')
        return null
      }
      if (act === 'claim') {
        const cur = store.gift()
        if (!canClaimDaily(cur, today)) return null
        const { state, gift } = claimDaily(cur, today)
        store.setGift(state)
        bannerEmoji = gift.emoji
        banner = `${gift.day}일차 ${gift.name} — ${gift.desc}`
        audio.play('cheer')
        particles = [...particles, ...burst(rng, 180, 170, 22)]
        return null
      }
      if (act === 'spin') {
        if (spinning) return null
        const cur = store.gift()
        if (!canSpin(cur, today)) return null
        // 결과를 먼저 정해 저장한다 — 도중에 나가거나 꺼져도 선물이 남는다
        const slot = rng.pick(WHEEL_SLOTS)
        store.setGift({ ...consumeSpin(cur, today), pendingSpin: slot.id })
        spinning = true
        spinT = 0
        spinFrom = wheelAngle
        spinTo = wheelAngleFor(WHEEL_SLOTS.indexOf(slot), wheelAngle, 0.15 + rng.next() * 0.7)
        offer = null
        banner = '두근두근! 어떤 선물이 나올까요?'
        bannerEmoji = '🎡'
        audio.play('magic')
      }
      return null
    },

    pointerMove(): void {},
    pointerUp(): void {},
    key(): void {},

    escape(): 'hub' | 'stay' {
      settleSpin()
      return 'hub'
    },

    blur(): void {},

    label(): string {
      const g = refreshSpins(store.gift(), todayKey())
      return `보물 별 ${g.stars}개 · 무료 룰렛 ${g.spinsLeft}회`
    },

    track: () => 'closet',
  }
}
