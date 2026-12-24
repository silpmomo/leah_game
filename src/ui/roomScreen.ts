/**
 * 공주 방 꾸미기(인형의 집) 화면.
 *
 * 4개 공간(침실·정원·드레스룸·주방)을 오가며 가구를 놓고, 가구를 두드려
 * 불빛·촛불·하트 기믹을 켜고 끌 수 있다. 리아도 방 안에서 자유롭게 끌고
 * 다니며 침대에서 자고, 인형을 안고, 왕좌에 앉는 등 모든 모션으로 반응한다.
 */
import { VIEW_W, gridRect, inRect, type Rect } from '../engine/view'
import {
  circlePath,
  ellipsePath,
  heartPath,
  linear,
  polyPath,
  radial,
  rectPath,
  rrectPath,
  starPath,
  type Shape,
} from '../engine/shapes'
import { DOLL_H, DOLL_W, type Expression } from '../doll/body'
import { composeDoll, type Outfit, type Resolve } from '../doll/outfit'
import type { Tints } from '../doll/tint'
import { FURNITURE, furnitureOf, type FurnitureKind } from '../room/items'
import {
  DEFAULT_DOLL_POS,
  DOLL_VIS_H,
  FLOOR_Y,
  ROOMS,
  ROOM_H,
  ROOM_W,
  drawOrder,
  type DollPos,
  type DollPose,
  type Placed,
  type RoomId,
} from '../room/rules'
import { paintCrop, paintInBox, paintShape } from '../render/paint'
import {
  TOP_H,
  UI,
  drawButton,
  drawSky,
  drawTopBar,
  fillGlow,
  fillRRect,
  strokeRRect,
  text,
} from '../render/ui'

export const ROOM_RECT: Rect = { x: 0, y: TOP_H, w: ROOM_W, h: ROOM_H }

export const PER_PAGE = 8
const CELL_W = 72
const CELL_H = 46
const PAL_X = 30
const PAL_Y = 482

export function paletteRect(i: number): Rect {
  return gridRect(i, 4, PAL_X, PAL_Y, CELL_W, CELL_H, 4, 6)
}

/** 방 전환 탭 4개 (방 상단 안쪽, 벽 가구 위 여백) */
export function roomTabRect(i: number): Rect {
  const w = 83
  const gap = 4
  const startX = (VIEW_W - (ROOMS.length * w + (ROOMS.length - 1) * gap)) / 2
  return { x: startX + i * (w + gap), y: ROOM_RECT.y + 6, w, h: 24 }
}

export const PREV_RECT: Rect = { x: 3, y: 500, w: 22, h: 74 }
export const NEXT_RECT: Rect = { x: VIEW_W - 25, y: 500, w: 22, h: 74 }
export const TRASH_RECT: Rect = { x: 40, y: 588, w: 130, h: 44 }
export const CLEAR_RECT: Rect = { x: 190, y: 588, w: 130, h: 44 }

export function pageCountOf(): number {
  return Math.ceil(FURNITURE.length / PER_PAGE)
}

export type RoomAction =
  | { kind: 'roomTab'; id: RoomId }
  | { kind: 'room'; x: number; y: number }
  | { kind: 'palette'; index: number }
  | { kind: 'page'; dir: 1 | -1 }
  | { kind: 'trash' }
  | { kind: 'clear' }

export function roomHit(px: number, py: number): RoomAction | null {
  for (let i = 0; i < ROOMS.length; i++) {
    if (inRect(roomTabRect(i), px, py)) return { kind: 'roomTab', id: ROOMS[i]!.id }
  }
  if (inRect(ROOM_RECT, px, py)) {
    return { kind: 'room', x: px - ROOM_RECT.x, y: py - ROOM_RECT.y }
  }
  for (let i = 0; i < PER_PAGE; i++) {
    if (inRect(paletteRect(i), px, py)) return { kind: 'palette', index: i }
  }
  if (inRect(PREV_RECT, px, py)) return { kind: 'page', dir: -1 }
  if (inRect(NEXT_RECT, px, py)) return { kind: 'page', dir: 1 }
  if (inRect(TRASH_RECT, px, py)) return { kind: 'trash' }
  if (inRect(CLEAR_RECT, px, py)) return { kind: 'clear' }
  return null
}

/** 공간별 배경 — 벽지와 바닥 */
function roomScene(roomId: RoomId): Shape[] {
  const out: Shape[] = []
  if (roomId === 'garden') {
    out.push({
      d: rectPath(0, 0, ROOM_W, FLOOR_Y),
      fill: linear(0, 0, 0, FLOOR_Y, [
        [0, '#bfe7ff'],
        [1, '#e8f7ff'],
      ]),
    })
    for (const [cx, cy, r] of [
      [68, 72, 22],
      [92, 68, 26],
      [118, 74, 20],
      [252, 84, 20],
      [274, 78, 24],
      [298, 84, 18],
    ] as const) {
      out.push({ d: circlePath(cx, cy, r), fill: 'rgba(255,255,255,.85)' })
    }
    for (let x = 14; x < ROOM_W; x += 28) {
      out.push({ d: rrectPath(x, FLOOR_Y - 42, 16, 42, 6), fill: '#fffaf4' })
      out.push({ d: rrectPath(x, FLOOR_Y - 42, 16, 42, 6), stroke: '#e6d8c8', lw: 1.2 })
    }
    out.push({ d: rectPath(0, FLOOR_Y - 26, ROOM_W, 8), fill: '#fffaf4' })
    out.push({
      d: rectPath(0, FLOOR_Y, ROOM_W, ROOM_H - FLOOR_Y),
      fill: linear(0, FLOOR_Y, 0, ROOM_H, [
        [0, '#a6e090'],
        [1, '#79bf68'],
      ]),
    })
    for (let i = 0; i < 8; i++) {
      out.push({
        d: circlePath(24 + i * 46, FLOOR_Y + 24 + (i % 3) * 34, 4),
        fill: i % 2 === 0 ? '#ffe5f0' : '#fff5b8',
      })
    }
    return out
  }

  if (roomId === 'dressing') {
    out.push({
      d: rectPath(0, 0, ROOM_W, FLOOR_Y),
      fill: linear(0, 0, 0, FLOOR_Y, [
        [0, '#e3d4ff'],
        [1, '#f3ecff'],
      ]),
    })
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 8; col++) {
        const cx = col * 48 + (row % 2) * 24
        const cy = 54 + row * 46
        out.push({
          d: polyPath([cx, cy - 8, cx + 8, cy, cx, cy + 8, cx - 8, cy]),
          fill: 'rgba(255,255,255,.45)',
        })
      }
    }
    out.push(
      { d: rectPath(0, FLOOR_Y - 12, ROOM_W, 14), fill: '#ffffff' },
      {
        d: rectPath(0, FLOOR_Y, ROOM_W, ROOM_H - FLOOR_Y),
        fill: linear(0, FLOOR_Y, 0, ROOM_H, [
          [0, '#f5e8f8'],
          [1, '#dfd0ea'],
        ]),
      },
    )
    for (let i = 1; i < 8; i++) {
      out.push({
        d: `M${(i * ROOM_W) / 8},${FLOOR_Y}L${(i * ROOM_W) / 8 - 34},${ROOM_H}`,
        stroke: 'rgba(255,255,255,.55)',
        lw: 1.5,
      })
    }
    return out
  }

  if (roomId === 'bakery') {
    out.push({
      d: rectPath(0, 0, ROOM_W, FLOOR_Y),
      fill: linear(0, 0, 0, FLOOR_Y, [
        [0, '#d8f7ee'],
        [1, '#f4fff9'],
      ]),
    })
    for (let x = 0; x < ROOM_W; x += 36) {
      out.push({ d: `M${x},36L${x},${FLOOR_Y}`, stroke: 'rgba(255,255,255,.6)', lw: 1.2 })
    }
    for (let y = 60; y < FLOOR_Y; y += 36) {
      out.push({ d: `M0,${y}L${ROOM_W},${y}`, stroke: 'rgba(255,255,255,.6)', lw: 1.2 })
    }
    out.push(
      { d: rectPath(0, FLOOR_Y - 12, ROOM_W, 14), fill: '#fff1db' },
      { d: rectPath(0, FLOOR_Y, ROOM_W, ROOM_H - FLOOR_Y), fill: '#fff5e4' },
    )
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 10; c++) {
        if ((r + c) % 2 === 0) {
          out.push({
            d: rectPath(c * 36, FLOOR_Y + r * 30, 36, 30),
            fill: 'rgba(244, 185, 198, .28)',
          })
        }
      }
    }
    return out
  }

  out.push({
    d: rectPath(0, 0, ROOM_W, FLOOR_Y),
    fill: linear(0, 0, 0, FLOOR_Y, [
      [0, '#ffd9ea'],
      [1, '#ffeaf3'],
    ]),
  })
  for (let i = 0; i < 9; i++) {
    out.push({
      d: rectPath(i * 42 + 12, 0, 12, FLOOR_Y),
      fill: 'rgba(255,255,255,.45)',
    })
  }
  for (let i = 0; i < 10; i++) {
    out.push({
      d: starPath(26 + ((i * 71) % (ROOM_W - 40)), 44 + ((i * 53) % (FLOOR_Y - 80)), 5, 2),
      fill: 'rgba(255,255,255,.7)',
    })
  }
  out.push(
    { d: rectPath(0, FLOOR_Y - 12, ROOM_W, 14), fill: '#f7f0f8' },
    {
      d: rectPath(0, FLOOR_Y, ROOM_W, ROOM_H - FLOOR_Y),
      fill: linear(0, FLOOR_Y, 0, ROOM_H, [
        [0, '#e8c39a'],
        [1, '#c99a6c'],
      ]),
    },
  )
  for (let i = 1; i < 8; i++) {
    out.push({
      d: `M${(i * ROOM_W) / 8},${FLOOR_Y}L${(i * ROOM_W) / 8 - 40},${ROOM_H}`,
      stroke: 'rgba(255,255,255,.28)',
      lw: 1.4,
    })
  }
  return out
}

/** 가구를 두드려 켠 상태(active)일 때 덧그리는 기믹 효과 */
function activeEffect(p: Placed, tick: number): Shape[] {
  const pulse = 0.88 + 0.12 * Math.sin(tick * 0.14)
  const bob = Math.sin(tick * 0.12) * 3
  switch (p.kind) {
    case 'lamp':
    case 'chandelier': {
      const cy = p.kind === 'lamp' ? p.y - 52 : p.y - 18
      const r = (p.kind === 'lamp' ? 42 : 48) * pulse
      return [
        {
          d: circlePath(p.x, cy, r),
          fill: radial(p.x, cy, 4, r, [
            [0, 'rgba(255, 246, 178, 0.72)'],
            [0.6, 'rgba(255, 224, 130, 0.28)'],
            [1, 'rgba(255, 224, 130, 0)'],
          ]),
        },
        { d: starPath(p.x - 16, cy - 12 + bob * 0.4, 4.5, 1.8, 4), fill: '#fff8c8' },
        { d: starPath(p.x + 18, cy - 6 - bob * 0.4, 3.8, 1.5, 4), fill: '#fff8c8' },
      ]
    }
    case 'cake':
      return [
        {
          d: circlePath(p.x, p.y - 44, 16 * pulse),
          fill: radial(p.x, p.y - 44, 2, 16 * pulse, [
            [0, 'rgba(255, 232, 120, 0.85)'],
            [1, 'rgba(255, 180, 90, 0)'],
          ]),
        },
        { d: ellipsePath(p.x, p.y - 44 + bob * 0.25, 3.6, 6.2), fill: '#ffae38' },
        { d: ellipsePath(p.x, p.y - 43 + bob * 0.25, 2, 3.5), fill: '#fff7c4' },
        { d: starPath(p.x - 14, p.y - 36, 4, 1.5, 4), fill: '#ffe37a' },
        { d: starPath(p.x + 15, p.y - 40, 3.5, 1.4, 4), fill: '#ff9ec4' },
      ]
    case 'puppy':
    case 'teddy':
      return [
        { d: heartPath(p.x + 12, p.y - 42 + bob, 6.5), fill: '#ff78a8' },
        { d: heartPath(p.x - 10, p.y - 36 - bob * 0.7, 4.5), fill: '#ffb3d1' },
      ]
    case 'teatable':
      return [
        {
          d: `M${p.x - 6},${p.y - 42}Q${p.x - 10},${p.y - 50 + bob} ${p.x - 4},${p.y - 58 + bob}`,
          stroke: 'rgba(255,255,255,.85)',
          lw: 2.2,
          cap: 'round',
        },
        {
          d: `M${p.x + 2},${p.y - 44}Q${p.x + 6},${p.y - 52 - bob} ${p.x},${p.y - 60 - bob}`,
          stroke: 'rgba(255,255,255,.75)',
          lw: 2,
          cap: 'round',
        },
      ]
    case 'curtain':
      return [
        {
          d: polyPath([p.x - 20, p.y - 76, p.x + 20, p.y - 76, p.x + 42, p.y + 18, p.x - 42, p.y + 18]),
          fill: linear(p.x, p.y - 76, p.x, p.y + 18, [
            [0, 'rgba(255, 248, 196, 0.42)'],
            [1, 'rgba(255, 248, 196, 0)'],
          ]),
        },
      ]
    default:
      return [
        { d: starPath(p.x - 18, p.y - 44 + bob, 5, 2, 4), fill: '#ffe37a' },
        { d: starPath(p.x + 18, p.y - 36 - bob, 4.2, 1.6, 4), fill: '#ffffff' },
      ]
  }
}

/** 품에 안은 소품 그리기 (리아 몸 좌표계 기준) */
function drawHeldItem(
  ctx: CanvasRenderingContext2D,
  kind: FurnitureKind,
  cx: number,
  cy: number,
  tick: number,
): void {
  const f = furnitureOf(kind)
  if (!f) return
  const rock = Math.sin(tick * 0.14) * 0.08
  const bob = Math.sin(tick * 0.14) * 1.5
  const scale = kind === 'balloon' ? 0.44 : 0.62
  ctx.save()
  ctx.translate(cx, cy + bob)
  ctx.rotate(rock)
  ctx.scale(scale, scale)
  for (const s of f.build(0, f.height * 0.42)) paintShape(ctx, s)
  ctx.restore()
}

export type RoomView = {
  roomId?: RoomId
  layout: readonly Placed[]
  /** 창고에서 고른 가구 (없으면 null) */
  picked: string | null
  /** 방에서 잡은 가구 번호 */
  selected: number | null
  page: number
  outfit: Outfit
  tints?: Tints
  resolve: Resolve
  muted: boolean
  message: string
  stickers?: number
  doll?: DollPos
  pose?: DollPose
  held?: FurnitureKind | null
  expr?: Expression
  draggingDoll?: boolean
  tick?: number
}

export function drawRoomScreen(ctx: CanvasRenderingContext2D, v: RoomView): void {
  const roomId = v.roomId ?? 'bedroom'
  const doll = v.doll ?? DEFAULT_DOLL_POS
  const pose = v.pose ?? 'idle'
  const held = v.held ?? null
  const tick = v.tick ?? 0
  const theme = ROOMS.find((r) => r.id === roomId) ?? ROOMS[0]!

  drawSky(ctx, 'pink')

  // 방
  ctx.save()
  ctx.beginPath()
  ctx.clip(new Path2D(rrectPath(ROOM_RECT.x, ROOM_RECT.y, ROOM_RECT.w, ROOM_RECT.h, 0)))
  ctx.translate(ROOM_RECT.x, ROOM_RECT.y)
  for (const s of roomScene(roomId)) paintShape(ctx, s)

  const order = drawOrder(v.layout)
  let dollDrawn = false

  const drawDoll = (): void => {
    const w = 52
    const h = DOLL_VIS_H
    const shapes = composeDoll(v.outfit, {
      resolve: v.resolve,
      expr: pose === 'sleep' ? 'sleep' : (v.expr ?? 'happy'),
      tints: v.tints,
    })

    if (pose === 'sleep') {
      // 침대 일러스트의 왼쪽 위 베개에 머리를 대고, 침대 자체 이불선 아래는 클리핑해 겹침 없이 쏙 들어가게 그린다
      const breath = 1 + Math.sin(tick * 0.08) * 0.018
      ctx.save()
      // 베개 쪽(이불 접힌 선 위쪽)만 보이도록 대각선 클립
      ctx.beginPath()
      ctx.moveTo(doll.x - 56, doll.y - 76)
      ctx.lineTo(doll.x + 16, doll.y - 76)
      ctx.lineTo(doll.x + 14, doll.y - 44)
      ctx.lineTo(doll.x - 20, doll.y - 22)
      ctx.lineTo(doll.x - 56, doll.y - 22)
      ctx.closePath()
      ctx.clip()

      // 머리가 왼쪽 위 베개(doll.x - 22, doll.y - 40)에 오도록 -68도 회전 배치
      ctx.translate(doll.x - 22, doll.y - 40)
      ctx.rotate(-1.18)
      ctx.scale(0.86, 0.86 * breath)
      paintInBox(ctx, shapes, { x: -w / 2, y: -14, w, h }, { w: DOLL_W, h: DOLL_H })
      ctx.restore()

      // 떠다니는 Zzz (베개 위)
      const zFloat = (tick * 0.6) % 22
      text(ctx, 'Z', doll.x - 34, doll.y - 56 - zFloat * 0.55, {
        size: 10.5,
        bold: true,
        color: '#8e62b8',
      })
      text(ctx, 'z', doll.x - 24, doll.y - 65 - ((zFloat + 10) % 22) * 0.55, {
        size: 8,
        bold: true,
        color: '#b48ae0',
      })
      dollDrawn = true
      return
    }

    let rot = 0
    let yOff = 0
    let sx = 1
    let sy = 1
    if (pose === 'walk') {
      rot = Math.sin(tick * 0.36) * 0.075
      yOff = -Math.abs(Math.sin(tick * 0.36)) * 4
    } else if (pose === 'sit') {
      yOff = -10 + Math.sin(tick * 0.1) * 1.2
      sy = 0.9
    } else if (pose === 'eat') {
      yOff = Math.sin(tick * 0.24) * 3.5
      rot = Math.sin(tick * 0.24) * 0.04
    } else if (pose === 'admire') {
      rot = Math.sin(tick * 0.14) * 0.055
      sx = 1 + Math.sin(tick * 0.14) * 0.02
    } else if (pose === 'hold') {
      rot = Math.sin(tick * 0.14) * 0.03
      yOff = Math.sin(tick * 0.14) * 1.5
    } else {
      sy = 1 + Math.sin(tick * 0.08) * 0.008
    }

    paintShape(ctx, {
      d: ellipsePath(doll.x, doll.y - 1.5, pose === 'walk' ? 14 : 17, 5),
      fill: v.draggingDoll ? 'rgba(255, 215, 106, .6)' : 'rgba(60, 28, 82, .18)',
    })

    ctx.save()
    ctx.translate(doll.x, doll.y + yOff)
    ctx.rotate(rot)
    ctx.scale(sx, sy)
    paintInBox(ctx, shapes, { x: -w / 2, y: -h, w, h }, { w: DOLL_W, h: DOLL_H })

    if (held) {
      drawHeldItem(ctx, held, 3, -62, tick)
      if (pose === 'hold') {
        paintShape(ctx, {
          d: heartPath(17, -86 + Math.sin(tick * 0.16) * 2.5, 4.5),
          fill: '#ff78a8',
        })
      }
    }
    ctx.restore()

    if (pose === 'admire') {
      paintShape(ctx, {
        d: starPath(doll.x - 22, doll.y - 96 + Math.sin(tick * 0.16) * 2.5, 4.2, 1.7, 4),
        fill: '#ffe37a',
      })
      paintShape(ctx, {
        d: starPath(doll.x + 22, doll.y - 84 - Math.sin(tick * 0.16) * 2.5, 3.6, 1.5, 4),
        fill: '#ffffff',
      })
    } else if (pose === 'eat') {
      paintShape(ctx, {
        d: heartPath(doll.x + 17, doll.y - 92 + Math.sin(tick * 0.2) * 2.5, 4.2),
        fill: '#ff8fc0',
      })
    }
    dollDrawn = true
  }

  for (const i of order) {
    const p = v.layout[i]!
    const f = furnitureOf(p.kind)
    if (!f) continue
    if (!dollDrawn && !f.onWall && p.y > doll.y) drawDoll()
    if (i === v.selected) {
      paintShape(ctx, {
        d: ellipsePath(p.x, p.y, f.halfW + 4, 8),
        fill: 'rgba(255,215,106,.55)',
      })
    }
    const yOff = p.active && p.kind === 'balloon' ? Math.sin(tick * 0.14) * 4 : 0
    for (const s of f.build(p.x, p.y + yOff)) paintShape(ctx, s)
    if (p.active) {
      for (const s of activeEffect(p, tick)) paintShape(ctx, s)
    }
  }
  if (!dollDrawn) drawDoll()

  ctx.restore()

  strokeRRect(ctx, ROOM_RECT, 0, 'rgba(255,255,255,.6)', 2)
  drawTopBar(ctx, '공주 인형의 집', v.muted, {
    tag: `${theme.name} ${v.layout.length}개`,
    tagIcon: theme.emoji,
    stickers: v.stickers ?? 0,
  })

  for (let i = 0; i < ROOMS.length; i++) {
    const r = ROOMS[i]!
    const rect = roomTabRect(i)
    const active = r.id === roomId
    fillRRect(ctx, { ...rect, y: rect.y + 1.5 }, 12, 'rgba(58,28,82,.14)')
    if (active) fillGlow(ctx, rect, 12)
    else fillRRect(ctx, rect, 12, 'rgba(255,255,255,.82)')
    strokeRRect(ctx, rect, 12, active ? UI.white : UI.panelLine, active ? 2 : 1.2)
    text(ctx, `${r.emoji} ${r.name}`, rect.x + rect.w / 2, rect.y + rect.h / 2 + 0.5, {
      size: 9.5,
      bold: true,
      color: UI.ink,
      maxW: rect.w - 6,
    })
  }

  fillRRect(ctx, { x: 8, y: ROOM_RECT.y + ROOM_H - 26, w: VIEW_W - 16, h: 20 }, 10, UI.panel)
  text(ctx, v.message, VIEW_W / 2, ROOM_RECT.y + ROOM_H - 16, {
    size: 10,
    bold: true,
    color: UI.ink,
    maxW: VIEW_W - 30,
  })

  const start = v.page * PER_PAGE
  for (let i = 0; i < PER_PAGE; i++) {
    const f = FURNITURE[start + i]
    const r = paletteRect(i)
    if (!f) {
      fillRRect(ctx, r, 10, 'rgba(255,255,255,.3)')
      continue
    }
    const on = v.picked === f.kind
    fillRRect(ctx, { ...r, y: r.y + 2 }, 10, UI.shadow)
    if (on) fillGlow(ctx, r, 10)
    else fillRRect(ctx, r, 10, UI.cell)
    strokeRRect(ctx, r, 10, UI.white, on ? 2.4 : 1.4)
    paintCrop(
      ctx,
      f.build(0, 0),
      { x: r.x + 3, y: r.y + 2, w: r.w - 6, h: r.h - 14 },
      { x: -f.halfW - 3, y: -f.height - 4, w: f.halfW * 2 + 6, h: f.height + 8 },
    )
    text(ctx, f.name, r.x + r.w / 2, r.y + r.h - 7, {
      size: 7.5,
      bold: on,
      color: UI.ink,
      maxW: r.w - 4,
    })
  }

  if (pageCountOf() > 1) {
    for (const [r, label] of [
      [PREV_RECT, '◀'],
      [NEXT_RECT, '▶'],
    ] as const) {
      fillRRect(ctx, r, 8, UI.panel)
      text(ctx, label, r.x + r.w / 2, r.y + r.h / 2, { size: 11, color: UI.lavender })
    }
  }

  drawButton(ctx, TRASH_RECT, '🗑️ 치우기', {
    accent: UI.pinkSoft,
    disabled: v.selected === null,
    size: 12,
  })
  drawButton(ctx, CLEAR_RECT, '↺ 다치우기', { accent: UI.lavenderSoft, size: 12 })
}
