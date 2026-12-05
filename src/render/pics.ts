/**
 * 상자에 맞춘 일러스트를 캔버스에 바로 그린다 (스티커처럼 Shape 를 거치지 않는 곳).
 * 자리 계산은 doll/pics.ts.
 */
import type { Rect } from '../engine/view'
import { isPicName, picRect, type PicFit } from '../doll/pics'
import { artImage } from './images'

/** 그림이 아직이면 false — 부른 쪽이 대신 그린다 */
export function drawPic(ctx: CanvasRenderingContext2D, name: string, box: Rect, opts: PicFit = {}): boolean {
  if (!isPicName(name)) return false
  const im = artImage(name)
  if (!im) return false
  const r = picRect(name, box, opts)
  ctx.drawImage(im, r.x, r.y, r.w, r.h)
  return true
}
