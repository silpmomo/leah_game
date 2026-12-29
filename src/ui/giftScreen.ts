/**
 * 3단계 — 광고 없는 오늘의 선물 & 행운 룰렛 화면.
 */
import { VIEW_W, inRect, type Rect } from '../engine/view'
import { circlePath } from '../engine/shapes'
import { paintShape } from '../render/paint'
import {
  UI,
  drawButton,
  drawCheckBadge,
  drawCta,
  drawPanel,
  drawSky,
  drawTopBar,
  fillRRect,
  strokeRRect,
  text,
} from '../render/ui'
import {
  DAILY_GIFTS,
  DAILY_SPINS,
  WHEEL_SLOTS,
  canClaimDaily,
  type GiftState,
} from '../gift/rules'

export const DAILY_PANEL_RECT: Rect = { x: 16, y: 86, w: VIEW_W - 32, h: 126 }
export const DAILY_CLAIM_RECT: Rect = { x: 64, y: 168, w: VIEW_W - 128, h: 36 }
export const WHEEL_PANEL_RECT: Rect = { x: 16, y: 220, w: VIEW_W - 32, h: 404 }
export const SPIN_RECT: Rect = { x: 66, y: 504, w: VIEW_W - 132, h: 48 }
const BANNER_RECT: Rect = { x: 30, y: 562, w: VIEW_W - 60, h: 48 }
/** 깜짝 코디가 나왔을 때만 배너 오른쪽에 뜬다 */
export const WEAR_RECT: Rect = { x: 232, y: 568, w: 90, h: 34 }

const WHEEL_CX = VIEW_W / 2
const WHEEL_CY = 378
const WHEEL_R = 104

export function giftHit(px: number, py: number): 'claim' | 'spin' | 'wear' | null {
  if (inRect(DAILY_CLAIM_RECT, px, py)) return 'claim'
  if (inRect(SPIN_RECT, px, py)) return 'spin'
  if (inRect(WEAR_RECT, px, py)) return 'wear'
  return null
}

export type GiftView = {
  state: GiftState
  today: string
  wheelAngle: number
  spinning: boolean
  banner: string | null
  bannerEmoji: string
  /** 아직 안 입은 깜짝 코디가 있는가 */
  canWear: boolean
  muted: boolean
  stickers: number
}

export function drawGiftScreen(ctx: CanvasRenderingContext2D, v: GiftView): void {
  drawSky(ctx, 'lavender')
  drawTopBar(ctx, '오늘의 선물', v.muted, {
    back: '허브',
    tag: `보물 별 ⭐ ${v.state.stars}`,
    tagIcon: '🎁',
    stickers: v.stickers,
  })

  // ── 1. 7일 출석 선물 패널 ───────────────────────────────────
  drawPanel(ctx, DAILY_PANEL_RECT, 18)
  text(ctx, '📅 매일매일 공주 선물 (광고 없음!)', VIEW_W / 2, DAILY_PANEL_RECT.y + 18, {
    size: 12,
    bold: true,
    color: UI.ink,
  })

  const claimable = canClaimDaily(v.state, v.today)
  const nextIdx = v.state.streak % DAILY_GIFTS.length
  const cellW = 42
  const gap = 4
  const startX = VIEW_W / 2 - (7 * cellW + 6 * gap) / 2
  const cellY = DAILY_PANEL_RECT.y + 32

  for (let i = 0; i < DAILY_GIFTS.length; i++) {
    const g = DAILY_GIFTS[i]!
    const r: Rect = { x: startX + i * (cellW + gap), y: cellY, w: cellW, h: 44 }
    const done = i < v.state.streak
    const isToday = claimable && i === nextIdx
    fillRRect(ctx, r, 10, isToday ? '#fff2b2' : done ? '#e5f8df' : UI.cell)
    strokeRRect(ctx, r, 10, isToday ? UI.goldDeep : done ? UI.greenDeep : UI.white, isToday ? 2.2 : 1.2)
    text(ctx, g.emoji, r.x + r.w / 2, r.y + 16, { size: 16 })
    text(ctx, `${g.day}일`, r.x + r.w / 2, r.y + 35, {
      size: 8.5,
      bold: isToday,
      color: UI.inkSoft,
    })
    if (done) drawCheckBadge(ctx, r.x + r.w - 7, r.y + 7, 6)
  }

  drawButton(
    ctx,
    DAILY_CLAIM_RECT,
    claimable ? '🎁 오늘의 선물 열기!' : '✅ 오늘 선물은 받았어요!',
    {
      accent: claimable ? '#ff8fc0' : UI.lavenderSoft,
      disabled: !claimable,
      ink: claimable ? UI.white : UI.inkDim,
      size: 13,
    },
  )

  // ── 2. 행운의 공주 룰렛 패널 ─────────────────────────────────
  drawPanel(ctx, WHEEL_PANEL_RECT, 20)
  text(ctx, '🎡 행운의 공주 룰렛', VIEW_W / 2, WHEEL_PANEL_RECT.y + 20, {
    size: 14,
    bold: true,
  })
  text(
    ctx,
    `오늘 무료 기회 ${v.state.spinsLeft} / ${DAILY_SPINS}`,
    VIEW_W / 2,
    WHEEL_PANEL_RECT.y + 40,
    {
      size: 11,
      bold: true,
      color: v.state.spinsLeft > 0 ? UI.pink : UI.inkSoft,
    },
  )

  // 룰렛 휠
  drawWheel(ctx, WHEEL_CX, WHEEL_CY, WHEEL_R, v.wheelAngle)

  // 돌리기 버튼
  const spinDisabled = v.spinning || v.state.spinsLeft <= 0
  drawCta(
    ctx,
    SPIN_RECT,
    v.spinning ? '✨ 돌아가는 중...' : v.state.spinsLeft > 0 ? '🎡 무료 룰렛 돌리기!' : '🌙 내일 또 만나요!',
    { disabled: spinDisabled },
  )

  // 결과 배너
  const bannerRect = BANNER_RECT
  fillRRect(ctx, bannerRect, 14, '#fff7e8')
  strokeRRect(ctx, bannerRect, 14, UI.creamLine, 1.6)
  if (v.banner) {
    const textW = (v.canWear ? WEAR_RECT.x : bannerRect.x + bannerRect.w) - bannerRect.x
    text(ctx, `${v.bannerEmoji} ${v.banner}`, bannerRect.x + textW / 2, bannerRect.y + 24, {
      size: 12,
      bold: true,
      color: UI.ink,
      maxW: textW - 20,
    })
    if (v.canWear) drawButton(ctx, WEAR_RECT, '👗 입어 보기', { accent: UI.pinkSoft, size: 11 })
  } else {
    text(ctx, '✨ 룰렛을 돌려 코디·가구·별 선물을 받아보세요!', VIEW_W / 2, bannerRect.y + 24, {
      size: 10.5,
      color: UI.inkSoft,
      maxW: bannerRect.w - 16,
    })
  }
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  angle: number,
): void {
  const n = WHEEL_SLOTS.length
  const seg = (Math.PI * 2) / n

  // 바깥 그림자 및 금색 테두리
  paintShape(ctx, { d: circlePath(cx, cy + 4, r + 6), fill: UI.shadow })
  paintShape(ctx, { d: circlePath(cx, cy, r + 5), fill: UI.gold })

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angle)
  for (let i = 0; i < n; i++) {
    const slot = WHEEL_SLOTS[i]!
    const a0 = -Math.PI / 2 + i * seg
    const a1 = a0 + seg
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, r, a0, a1)
    ctx.closePath()
    ctx.fillStyle = slot.color
    ctx.fill()
    ctx.strokeStyle = UI.white
    ctx.lineWidth = 2.5
    ctx.stroke()

    // 칸 중앙에 이모지와 이름
    const mid = (a0 + a1) / 2
    ctx.save()
    ctx.rotate(mid + Math.PI / 2)
    text(ctx, slot.emoji, 0, -r * 0.66, { size: 22 })
    text(ctx, slot.label, 0, -r * 0.42, { size: 9.5, bold: true, color: UI.ink })
    ctx.restore()
  }
  ctx.restore()

  // 중앙 금색 캡
  paintShape(ctx, { d: circlePath(cx, cy, 18), fill: UI.gold, stroke: UI.white, lw: 3 })
  text(ctx, '👑', cx, cy + 1, { size: 15 })

  // 12시 포인터 삼각형
  paintShape(ctx, {
    d: `M${cx - 11},${cy - r - 10}L${cx + 11},${cy - r - 10}L${cx},${cy - r + 10}Z`,
    fill: UI.pink,
    stroke: UI.white,
    lw: 2,
  })
}
