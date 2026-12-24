import { describe, expect, it } from 'vitest'
import { createRng } from '../src/engine/rng'
import { VIEW_H, VIEW_W, type Rect } from '../src/engine/view'
import { TOP_H } from '../src/render/ui'
import {
  BALLOON_STAGES,
  PET_STAGES,
  applyPetAction,
  balloonPoints,
  decayPet,
  defaultPetSave,
  hitBalloon,
  hydratePet,
  popBalloonAt,
  spawnBalloon,
  stageStars,
  stepBalloons,
} from '../src/minigame/rules'
import {
  BALLOON_CARD_RECT,
  BALLOON_NEXT_RECT,
  BALLOON_RETRY_RECT,
  PET_BTN_BATH,
  PET_BTN_DRESS,
  PET_BTN_FEED,
  PET_BTN_PLAY,
  PET_BTN_SLEEP,
  PET_BTN_TRICK,
  PET_CARD_RECT,
  PET_GAUGE_RECT,
  PET_GROWTH_RECT,
  PET_STAGE_RECT,
  balloonStageRect,
} from '../src/ui/minigameScreen'
import {
  DAILY_SPINS,
  WHEEL_SLOTS,
  canClaimDaily,
  canSpin,
  claimDaily,
  consumeSpin,
  emptyGift,
  refreshSpins,
  wheelIndexAtAngle,
} from '../src/gift/rules'
import {
  DAILY_CLAIM_RECT,
  DAILY_PANEL_RECT,
  SPIN_RECT,
  WHEEL_PANEL_RECT,
} from '../src/ui/giftScreen'

function inScreen(r: Rect): boolean {
  return r.x >= 0 && r.y >= 0 && r.x + r.w <= VIEW_W && r.y + r.h <= VIEW_H
}

describe('2단계 미니게임 규칙 (10스테이지 풍선 · 5단계 강아지 키우기)', () => {
  it('풍선 팡팡은 10개 스테이지가 있고 터치·무지개 연쇄·별점이 동작한다', () => {
    expect(BALLOON_STAGES).toHaveLength(10)
    const rng = createRng(42)
    const b = spawnBalloon(1, rng)
    const moved = stepBalloons([b], 500)
    expect(moved).toHaveLength(1)
    expect(moved[0]!.y).toBeLessThan(b.y)
    expect(hitBalloon(moved, moved[0]!.x, moved[0]!.y)).toBe(0)
    expect(hitBalloon(moved, 0, 0)).toBe(-1)
    expect(balloonPoints('rainbow')).toBe(3)

    // 무지개 풍선 주변 풍선 연쇄 터짐
    const rainbow = { ...moved[0]!, id: 1, x: 180, y: 300, kind: 'rainbow' as const }
    const near = { ...moved[0]!, id: 2, x: 220, y: 310, kind: 'normal' as const }
    const far = { ...moved[0]!, id: 3, x: 50, y: 120, kind: 'normal' as const }
    const res = popBalloonAt([rainbow, near, far], 0)
    expect(res.popped).toHaveLength(2)
    expect(res.remaining).toHaveLength(1)

    expect(stageStars(true, 15_000, 30_000)).toBe(3)
    expect(stageStars(true, 6_000, 30_000)).toBe(2)
    expect(stageStars(true, 1_000, 30_000)).toBe(1)
    expect(stageStars(false, 0, 30_000)).toBe(0)
  })

  it('강아지가 아기(Lv.1)부터 돌봄 경험치를 쌓아 다음 단계로 성장한다', () => {
    const rng = createRng(7)
    let p = hydratePet(defaultPetSave(), 'trick')
    expect(p.stage).toBe(0)
    expect(PET_STAGES).toHaveLength(5)

    // 시간이 지나면 게이지가 서서히 감소
    const decayed = decayPet(p, 10_000)
    expect(decayed.hunger).toBeLessThan(p.hunger)

    // 재주·밥·낮잠을 반복해 Lv.2로 성장
    let leveled = false
    for (let i = 0; i < 12; i++) {
      const act = i % 3 === 0 ? 'trick' : i % 3 === 1 ? 'feed' : 'sleep'
      const r = applyPetAction(p, act, rng)
      p = r.next
      if (r.leveledUp) {
        leveled = true
        break
      }
    }
    expect(leveled).toBe(true)
    expect(p.stage).toBe(1)
  })

  it('미니게임 화면의 모든 스테이지·버튼이 화면 안에 있다', () => {
    for (let i = 0; i < BALLOON_STAGES.length; i++) {
      const r = balloonStageRect(i)
      expect(inScreen(r)).toBe(true)
      expect(r.y).toBeGreaterThanOrEqual(TOP_H)
    }
    for (const r of [
      BALLOON_CARD_RECT,
      PET_CARD_RECT,
      BALLOON_NEXT_RECT,
      BALLOON_RETRY_RECT,
      PET_GROWTH_RECT,
      PET_STAGE_RECT,
      PET_GAUGE_RECT,
      PET_BTN_FEED,
      PET_BTN_BATH,
      PET_BTN_PLAY,
      PET_BTN_SLEEP,
      PET_BTN_TRICK,
      PET_BTN_DRESS,
    ]) {
      expect(inScreen(r)).toBe(true)
      expect(r.y).toBeGreaterThanOrEqual(TOP_H)
    }
  })
})

describe('3단계 오늘의 선물 & 룰렛 규칙', () => {
  it('하루 1회 출석 선물을 받고 다음 날 다시 받을 수 있다', () => {
    const g0 = emptyGift('2026-12-23')
    expect(canClaimDaily(g0, '2026-12-23')).toBe(true)
    const { state: g1, gift } = claimDaily(g0, '2026-12-23')
    expect(gift.day).toBe(1)
    expect(g1.stars).toBe(gift.stars)
    expect(canClaimDaily(g1, '2026-12-23')).toBe(false)
    expect(canClaimDaily(g1, '2026-12-24')).toBe(true)
  })

  it('무료 룰렛은 하루 3회 가능하고 다음 날 초기화된다', () => {
    let g = emptyGift('2026-12-23')
    expect(g.spinsLeft).toBe(DAILY_SPINS)
    for (let i = 0; i < DAILY_SPINS; i++) {
      expect(canSpin(g, '2026-12-23')).toBe(true)
      g = consumeSpin(g, '2026-12-23')
    }
    expect(canSpin(g, '2026-12-23')).toBe(false)
    const nextDay = refreshSpins(g, '2026-12-24')
    expect(nextDay.spinsLeft).toBe(DAILY_SPINS)
  })

  it('룰렛 각도에서 유효한 슬롯 인덱스를 계산한다', () => {
    for (let a = 0; a < 20; a += 0.37) {
      const idx = wheelIndexAtAngle(a)
      expect(idx).toBeGreaterThanOrEqual(0)
      expect(idx).toBeLessThan(WHEEL_SLOTS.length)
    }
  })

  it('오늘의 선물 화면 패널과 버튼이 모두 화면 안에 있다', () => {
    for (const r of [DAILY_PANEL_RECT, DAILY_CLAIM_RECT, WHEEL_PANEL_RECT, SPIN_RECT]) {
      expect(inScreen(r)).toBe(true)
      expect(r.y).toBeGreaterThanOrEqual(TOP_H)
    }
  })
})
