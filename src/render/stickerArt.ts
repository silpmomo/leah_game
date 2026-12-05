/**
 * 스티커 한 장 그리기 — 앨범 칸·자세히 보기·받았을 때 알림이 같이 쓴다.
 *
 * 일러스트(sticker-<id>, 흰 테두리가 있는 동그란 스티커)를 쓰고, 그림이 아직
 * 안 왔거나 없으면 예전처럼 색 동그라미 + 이모지로 그린다.
 */
import { circlePath } from '../engine/shapes'
import type { Sticker } from '../stickers/album'
import { paintShape } from './paint'
import { drawPic } from './pics'
import { text } from './ui'

/** (cx, cy) 가운데, 반지름 r. own 이 false 면 흐리게 (못 받은 스티커) */
export function drawStickerArt(
  ctx: CanvasRenderingContext2D,
  s: Sticker,
  cx: number,
  cy: number,
  r: number,
  own = true,
): void {
  ctx.save()
  if (!own) ctx.globalAlpha *= 0.28
  // 그림은 흰 테두리까지 포함이라 색 동그라미보다 조금 크게
  const side = r * 2.3
  const drawn = drawPic(ctx, `sticker-${s.id}`, { x: cx - side / 2, y: cy - side / 2, w: side, h: side })
  ctx.restore()
  if (drawn) return

  paintShape(ctx, { d: circlePath(cx, cy, r), fill: own ? s.color : 'rgba(74,51,87,.1)' })
  ctx.save()
  if (!own) ctx.globalAlpha *= 0.28
  text(ctx, s.emoji, cx, cy + 1, { size: r * 1.05 })
  ctx.restore()
}
