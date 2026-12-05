/**
 * 상자에 맞춰 그리는 일러스트 (방 가구·배경·왕관 공방 보석·스티커) — 자리 계산.
 *
 * 인형 조각(art.ts)은 판 위 자리가 정해져 있지만, 이 그림들은 쓰는 곳마다 상자가
 * 다르다. 그래서 원본 크기(pics.gen.ts)로 가로세로 비율만 알고, 상자 안에 맞춰
 * (contain) 또는 상자를 채워(cover) 놓는다. 그림 파일은 인형 조각과 같은
 * assets/doll/ 에 있다 (배포가 그 폴더만 받아 온다).
 *
 * 순수 모듈이다. 캔버스에 바로 그리는 것은 render/pics.ts.
 */
import type { Shape } from '../engine/shapes'
import type { Rect } from '../engine/view'
import { PICS, type PicName } from './pics.gen'

export { PICS, type PicName }

export type PicFit = {
  /** contain: 상자 안에 다 보이게 (기본) · cover: 상자를 꽉 채우고 넘치는 쪽은 잘림 */
  fit?: 'contain' | 'cover'
  /** 남는(넘치는) 자리를 어디로 몰까. 기본 center */
  align?: 'center' | 'bottom'
  /** 세로 기준을 비율로 (0 위 · 0.5 가운데 · 1 아래). 주면 align 보다 앞선다 */
  ay?: number
}

export function isPicName(name: string): name is PicName {
  return Object.prototype.hasOwnProperty.call(PICS, name)
}

/** 상자에 맞춘 자리 */
export function picRect(name: PicName, box: Rect, opts: PicFit = {}): Rect {
  const [pw, ph] = PICS[name]
  const k = opts.fit === 'cover' ? Math.max(box.w / pw, box.h / ph) : Math.min(box.w / pw, box.h / ph)
  const w = pw * k
  const h = ph * k
  const x = box.x + (box.w - w) / 2
  const ay = opts.ay ?? (opts.align === 'bottom' ? 1 : 0.5)
  const y = box.y + (box.h - h) * ay
  return { x, y, w, h }
}

/**
 * 그림 한 장을 Shape 로. 이름이 표에 없으면(에셋을 아직 안 구웠으면) alt 를 그대로 돌려준다.
 * alt 는 그림이 오기 전·없을 때 대신 그린다
 */
export function picShape(name: string, box: Rect, opts: PicFit = {}, alt: readonly Shape[] = []): Shape[] {
  if (!isPicName(name)) return [...alt]
  const r = picRect(name, box, opts)
  return [{ d: '', img: { name, x: r.x, y: r.y, w: r.w, h: r.h }, alt }]
}
