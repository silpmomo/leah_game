/**
 * 방 배치 규칙 — 4개 공간(인형의 집) + 리아 이동·소품 상호작용.
 *
 * 자유 놀이다. 목표도 시간 제한도 없고, 놓고 옮기고 치우고 두드려 놀 수 있다.
 * 다만 두 가지는 막는다:
 *   - 벽 물건이 바닥에, 바닥 물건이 벽에 뜨는 것 (y 를 구간으로 자른다)
 *   - 물건이나 리아가 방 밖으로 나가는 것
 */
import { clamp } from '../engine/view'
import { furnitureOf, type FurnitureKind } from './items'

/** 방 좌표계 */
export const ROOM_W = 360
export const ROOM_H = 392
/** 벽과 바닥의 경계 */
export const FLOOR_Y = 244

export const WALL_BAND = { min: 54, max: FLOOR_Y - 6 }
export const FLOOR_BAND = { min: FLOOR_Y + 14, max: ROOM_H - 8 }

export const MAX_ITEMS = 18

export type RoomId = 'bedroom' | 'garden' | 'dressing' | 'bakery'

export type RoomTheme = {
  id: RoomId
  name: string
  emoji: string
}

export const ROOMS: readonly RoomTheme[] = [
  { id: 'bedroom', name: '침실', emoji: '🛏️' },
  { id: 'garden', name: '정원', emoji: '🌸' },
  { id: 'dressing', name: '드레스룸', emoji: '👗' },
  { id: 'bakery', name: '주방', emoji: '🧁' },
]

export function isRoomId(v: unknown): v is RoomId {
  return typeof v === 'string' && ROOMS.some((r) => r.id === v)
}

export type Placed = {
  kind: FurnitureKind
  x: number
  y: number
  /** 두드려서 켜고 끄는 기믹 상태 (램프 불빛·케이크 촛불·강아지 하트 등) */
  active?: boolean
}

export type RoomSet = Record<RoomId, Placed[]>

export function emptyRooms(): RoomSet {
  return { bedroom: [], garden: [], dressing: [], bakery: [] }
}

export function sanitizeLayout(v: unknown): Placed[] {
  if (!Array.isArray(v)) return []
  const out: Placed[] = []
  for (const raw of v.slice(0, MAX_ITEMS)) {
    const o = (raw ?? {}) as Record<string, unknown>
    const f = typeof o.kind === 'string' ? furnitureOf(o.kind) : undefined
    if (!f) continue
    const x = Number(o.x)
    const y = Number(o.y)
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    const snapped = snap({ kind: f.kind, x, y })
    if (o.active === true) snapped.active = true
    out.push(snapped)
  }
  return out
}

/**
 * 다중 방 저장값 복구.
 * 예전 버전(배열 1개)으로 저장된 기록도 공주 침실(bedroom)로 그대로 옮긴다.
 */
export function sanitizeRooms(v: unknown): RoomSet {
  const out = emptyRooms()
  if (Array.isArray(v)) {
    out.bedroom = sanitizeLayout(v)
    return out
  }
  if (!v || typeof v !== 'object') return out
  const rec = v as Record<string, unknown>
  for (const r of ROOMS) {
    out[r.id] = sanitizeLayout(rec[r.id])
  }
  return out
}

/** 방 안으로, 그리고 알맞은 높이 구간으로 밀어 넣는다 */
export function snap(p: Placed): Placed {
  const f = furnitureOf(p.kind)
  if (!f) return p
  const band = f.onWall ? WALL_BAND : FLOOR_BAND
  const next: Placed = {
    kind: p.kind,
    x: clamp(p.x, f.halfW + 4, ROOM_W - f.halfW - 4),
    y: clamp(p.y, band.min, band.max),
  }
  if (p.active) next.active = true
  return next
}

export function isFull(list: readonly Placed[]): boolean {
  return list.length >= MAX_ITEMS
}

/** 가득 차면 가장 오래된 것을 밀어낸다 */
export function place(list: readonly Placed[], kind: FurnitureKind, x: number, y: number): Placed[] {
  const next = [...list, snap({ kind, x, y })]
  return next.length > MAX_ITEMS ? next.slice(next.length - MAX_ITEMS) : next
}

export function moveTo(list: readonly Placed[], index: number, x: number, y: number): Placed[] {
  const item = list[index]
  if (!item) return [...list]
  const next = [...list]
  next[index] = snap({ ...item, x, y })
  return next
}

export function toggleAt(list: readonly Placed[], index: number): Placed[] {
  const item = list[index]
  if (!item) return [...list]
  const next = [...list]
  const toggled: Placed = { kind: item.kind, x: item.x, y: item.y }
  if (!item.active) toggled.active = true
  next[index] = toggled
  return next
}

export function removeAt(list: readonly Placed[], index: number): Placed[] {
  return list.filter((_, i) => i !== index)
}

/**
 * 그리는 순서 — y 가 작은(뒤쪽) 것부터.
 *
 * 인덱스를 함께 돌려준다. 정렬된 배열만 주면 어느 것을 지워야 할지
 * 호출부가 알 수 없다.
 */
export function drawOrder(list: readonly Placed[]): number[] {
  return list
    .map((p, i) => ({ p, i }))
    .sort((a, b) => a.p.y - b.p.y || a.i - b.i)
    .map((e) => e.i)
}

/**
 * 두드린 자리의 물건. 앞(아래)에 있는 것이 먼저 잡힌다.
 */
export function pickAt(list: readonly Placed[], x: number, y: number): number | null {
  const order = drawOrder(list)
  for (let k = order.length - 1; k >= 0; k--) {
    const i = order[k]!
    const p = list[i]!
    const f = furnitureOf(p.kind)
    if (!f) continue
    if (
      x >= p.x - f.halfW &&
      x <= p.x + f.halfW &&
      y >= p.y - f.height &&
      y <= p.y + 6
    ) {
      return i
    }
  }
  return null
}

export function countOf(list: readonly Placed[], kind: FurnitureKind): number {
  return list.filter((p) => p.kind === kind).length
}

export function hasKind(list: readonly Placed[], kind: FurnitureKind): boolean {
  return list.some((p) => p.kind === kind)
}

// ── 방 안의 리아 (자유 이동 + 포즈 모션 + 품에 안기) ──────────

export type DollPos = { x: number; y: number }

export type DollPose = 'idle' | 'walk' | 'sleep' | 'sit' | 'eat' | 'admire' | 'hold'

export const HOLDABLE_KINDS: readonly FurnitureKind[] = ['teddy', 'puppy', 'balloon', 'cake']

export function isHoldable(kind: FurnitureKind): boolean {
  return HOLDABLE_KINDS.includes(kind)
}

export const DOLL_HALF_W = 24
export const DOLL_VIS_H = 112
export const DEFAULT_DOLL_POS: DollPos = { x: 306, y: ROOM_H - 12 }

export function clampDoll(x: number, y: number): DollPos {
  return {
    x: clamp(x, DOLL_HALF_W + 4, ROOM_W - DOLL_HALF_W - 4),
    y: clamp(y, FLOOR_BAND.min + 8, ROOM_H - 6),
  }
}

/** 방 좌표(x, y)가 리아 몸 안인지 판정 (침대에 누워 있을 때는 가로 상자) */
export function hitDoll(doll: DollPos, x: number, y: number, pose: DollPose = 'idle'): boolean {
  if (pose === 'sleep') {
    return (
      x >= doll.x - 52 &&
      x <= doll.x + 52 &&
      y >= doll.y - 54 &&
      y <= doll.y + 8
    )
  }
  return (
    x >= doll.x - DOLL_HALF_W &&
    x <= doll.x + DOLL_HALF_W &&
    y >= doll.y - DOLL_VIS_H &&
    y <= doll.y + 6
  )
}

/** 품에 안고 있는 소품을 두드렸는지 판정 */
export function hitHeldProp(doll: DollPos, x: number, y: number): boolean {
  return (
    x >= doll.x - 20 &&
    x <= doll.x + 22 &&
    y >= doll.y - 84 &&
    y <= doll.y - 42
  )
}

/** 리아 발 근처에 있는 가장 가까운 가구와 번호 찾기 (소켓·근접 반응용) */
export function nearbyFurniture(
  list: readonly Placed[],
  doll: DollPos,
  maxDist = 74,
): { index: number; item: Placed } | null {
  let best: { index: number; item: Placed } | null = null
  let bestDist = maxDist
  for (let index = 0; index < list.length; index++) {
    const p = list[index]!
    const f = furnitureOf(p.kind)
    if (!f) continue
    const dx = p.x - doll.x
    const dy = f.onWall ? FLOOR_Y + 20 - doll.y : p.y - doll.y
    const dist = Math.hypot(dx, dy)
    if (dist <= bestDist) {
      bestDist = dist
      best = { index, item: p }
    }
  }
  return best
}
