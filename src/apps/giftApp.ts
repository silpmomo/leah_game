/**
 * 3단계 — 광고 없는 오늘의 선물 & 행운 룰렛 앱.
 */
import type { Audio } from '../core/audio'
import { BACKDROPS } from '../doll/backdrop'
import { randomOutfit } from '../doll/outfit'
import { createRng } from '../engine/rng'
import { burst, stepParticles, type Particle } from '../engine/particles'
import { drawParticles } from '../render/effects'
import { backHit } from '../render/ui'
import { place } from '../room/rules'
import {
  WHEEL_SLOTS,
  canClaimDaily,
  canSpin,
  claimDaily,
  consumeSpin,
  refreshSpins,
  todayKey,
  wheelIndexAtAngle,
  type WheelSlot,
} from '../gift/rules'
import { drawGiftScreen, giftHit } from '../ui/giftScreen'
import type { Store } from './store'
import type { GameApp } from './types'

export function createGiftApp(store: Store, audio: Audio, seed = Date.now()): GameApp {
  const rng = createRng(seed)
  let particles: Particle[] = []

  let wheelAngle = 0
  let wheelVel = 0
  let spinning = false
  let banner: string | null = null
  let bannerEmoji = '🎁'

  function applyWheelReward(slot: WheelSlot): void {
    const cur = store.gift()
    bannerEmoji = slot.emoji
    if (slot.kind === 'stars') {
      store.setGift({ ...cur, stars: cur.stars + 3 })
      banner = '반짝 보물 별 3개를 받았어요!'
    } else if (slot.kind === 'outfit') {
      const next = randomOutfit(rng, store.extraItems())
      store.setOutfit(next)
      banner = '깜짝 공주 코디를 선물로 입혔어요!'
    } else if (slot.kind === 'backdrop') {
      const b = rng.pick(BACKDROPS)
      store.setBackdrop(b.id)
      banner = `${b.name} 배경 여행권을 받았어요!`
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

  return {
    screen: () => (spinning ? 'spinning' : 'gift'),

    enter(): void {
      const today = todayKey()
      const refreshed = refreshSpins(store.gift(), today)
      if (refreshed !== store.gift()) store.setGift(refreshed)
      spinning = false
      wheelVel = 0
      particles = []
    },

    update(dt: number): void {
      particles = stepParticles(particles, dt / 1000)
      if (!spinning) return
      const s = dt / 1000
      wheelAngle += wheelVel * s
      wheelVel *= Math.pow(0.28, s)
      if (wheelVel < 0.25) {
        wheelVel = 0
        spinning = false
        const idx = wheelIndexAtAngle(wheelAngle)
        const slot = WHEEL_SLOTS[idx]!
        applyWheelReward(slot)
      }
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
        muted: audio.muted(),
        stickers: store.stickerCount(),
      })
      drawParticles(ctx, particles)
    },

    pointerDown(px: number, py: number): 'hub' | null {
      if (backHit(px, py)) {
        audio.play('tap')
        return 'hub'
      }
      const act = giftHit(px, py)
      const today = todayKey()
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
        store.setGift(consumeSpin(cur, today))
        spinning = true
        wheelVel = 13 + rng.next() * 7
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
