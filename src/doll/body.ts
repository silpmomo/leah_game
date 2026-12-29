/**
 * 리아 인형의 몸·얼굴·기본 옷·기본 머리.
 *
 * 6등신 공주 인형(756 x 1344 마스터 판)으로 구성한다.
 * 몸·얼굴·머리·옷·구두·악세사리가 모두 같은 판 위에 그려져 있어,
 * 겹치기만 하면 위치가 정확히 맞는다.
 *
 * 좌표계: 200 x 440 상자. 머리 꼭대기 y≈15, 발끝 y≈425.
 */
import { starPath, type Shape } from '../engine/shapes'
import { art, fromSrc, type ArtName } from './art'

export const DOLL_W = 200
export const DOLL_H = 440

const at = (sx: number, sy: number): { x: number; y: number } => {
  const [x, y] = fromSrc(sx, sy)
  return { x, y }
}

/** 소품을 맞출 때 기준으로 삼는 자리들 (6등신 756x1344 판에서 잰 값) */
export const A = {
  headCx: 100,
  /** 맨머리 꼭대기 */
  headTop: fromSrc(0, 74)[1],
  /** 머리카락 꼭대기 (기본 머리) */
  hairTop: fromSrc(0, 68)[1],
  /** 머리 좌우 끝 */
  headL: fromSrc(283, 0)[0],
  headR: fromSrc(473, 0)[0],
  eyeY: fromSrc(0, 198)[1],
  chinY: fromSrc(0, 286)[1],
  /** 목 밑 — 목걸이가 걸린다 */
  collar: at(378, 345),
  shoulderY: fromSrc(0, 360)[1],
  waistY: fromSrc(0, 560)[1],
  hipY: fromSrc(0, 660)[1],
  /** 손 — 양팔을 살짝 벌린 정면 포즈 */
  handL: at(175, 715),
  handR: at(580, 715),
  kneeY: fromSrc(0, 945)[1],
  footY: fromSrc(0, 1278)[1],
  /** 귓불 */
  earL: at(306, 225),
  earR: at(450, 225),
} as const

// ── 몸 ─────────────────────────────────────────────────────────

/**
 * 인어 꼬리를 입었을 때 몸을 자르는 높이.
 * 손끝(y≈250)보다 아래, 꼬리가 다리보다 좁아지는 곳(y≈350)보다 위여야 한다.
 */
const TAIL_CUT_Y = 256

/** tail 이면 다리를 뺀다 — 꼬리 옆과 지느러미 아래로 살이 비어져 나온다 */
export function bodyShapes(tail = false): Shape[] {
  const body = art('d6-body')
  return [tail ? { ...body, clip: { x: 0, y: 0, w: DOLL_W, h: TAIL_CUT_Y } } : body]
}

// ── 얼굴 ───────────────────────────────────────────────────────

export type Expression = 'smile' | 'happy' | 'wink' | 'surprise' | 'sparkle' | 'sleep'

/**
 * 표정 오버레이.
 * 기본 얼굴은 d6-body 에 그려져 있고, 기쁨·반짝임·잠자기일 때 눈·볼터치·별을 더한다.
 */
export function faceShapes(expr: Expression = 'smile'): Shape[] {
  const out: Shape[] = []
  if (expr === 'sleep') {
    // 감은 눈 (부드러운 피부색 눈꺼풀 + 아래로 감긴 속눈썹 곡선 + 볼터치)
    const ey = A.eyeY
    const by = ey + 12
    out.push(
      { d: `M${A.headCx - 16},${ey} a7,5 0 1,0 14,0 a7,5 0 1,0 -14,0`, fill: '#f6d6c3' },
      { d: `M${A.headCx + 2},${ey} a7,5 0 1,0 14,0 a7,5 0 1,0 -14,0`, fill: '#f6d6c3' },
      { d: `M${A.headCx - 14},${ey} Q${A.headCx - 9},${ey + 4.5} ${A.headCx - 4},${ey}`, stroke: '#4a3228', lw: 1.8, cap: 'round' },
      { d: `M${A.headCx + 4},${ey} Q${A.headCx + 9},${ey + 4.5} ${A.headCx + 14},${ey}`, stroke: '#4a3228', lw: 1.8, cap: 'round' },
      { d: `M${A.headCx - 16},${by} a5,3 0 1,0 10,0 a5,3 0 1,0 -10,0`, fill: 'rgba(255,140,170,0.34)' },
      { d: `M${A.headCx + 6},${by} a5,3 0 1,0 10,0 a5,3 0 1,0 -10,0`, fill: 'rgba(255,140,170,0.34)' },
    )
    return out
  }
  if (expr !== 'smile') {
    const by = A.eyeY + 12
    out.push(
      { d: `M${A.headCx - 16},${by} a5,3 0 1,0 10,0 a5,3 0 1,0 -10,0`, fill: 'rgba(255,140,170,0.32)' },
      { d: `M${A.headCx + 6},${by} a5,3 0 1,0 10,0 a5,3 0 1,0 -10,0`, fill: 'rgba(255,140,170,0.32)' },
    )
  }
  if (expr === 'sparkle') {
    out.push(
      { d: starPath(A.headL - 2, A.headTop + 10, 6.5, 2.4, 4), fill: '#ffe37a' },
      { d: starPath(A.headR + 2, A.headTop + 22, 5.2, 2.0, 4), fill: '#ffe37a' },
    )
  }
  return out
}

// ── 머리 ───────────────────────────────────────────────────────

/**
 * 머리 색 8종 (0: 갈색 원본, 1~7: 색 변형).
 */
export const HAIR_SHADES = [
  { key: '', name: '갈색', css: '#5a3a2e' },
  { key: 'b', name: '주황', css: '#d9682f' },
  { key: 'c', name: '빨강', css: '#a8201f' },
  { key: 'd', name: '밤색', css: '#b8743f' },
  { key: 'e', name: '금발', css: '#f6d58a' },
  { key: 'f', name: '검정', css: '#2b2b33' },
  { key: 'g', name: '하양', css: '#f4f1ee' },
  { key: 'h', name: '회색', css: '#a0a0a0' },
] as const

export type HairStyle = { style: number; bangs?: number }

/** 6등신 머리 한 벌: 뒷머리(몸 뒤) + 윗머리·앞머리(얼굴 앞) */
export function hairLayers(h: HairStyle, shade = 0): { back: Shape[]; front: Shape[] } {
  const c = HAIR_SHADES[shade]?.key ?? ''
  return {
    back: [art(`d6-hair${h.style}-back${c}` as ArtName)],
    front: [art(`d6-hair${h.style}${c}` as ArtName)],
  }
}

/** 아무 머리도 고르지 않았을 때 — 긴 생머리 */
export const BASE_HAIR: HairStyle = { style: 2 }

export function baseHairBack(shade = 0): Shape[] {
  return hairLayers(BASE_HAIR, shade).back
}

export function baseHairFront(shade = 0): Shape[] {
  return hairLayers(BASE_HAIR, shade).front
}

// ── 기본 옷 (d6-body 에 흰 민소매 + 분홍 반바지가 기본 포함됨) ──

export function baseOutfitShapes(): Shape[] {
  return [{ d: 'M100,200', fill: 'none' }]
}
