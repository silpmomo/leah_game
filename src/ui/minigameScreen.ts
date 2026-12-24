/**
 * 2단계 미니게임 화면 — 메뉴 · 10스테이지 풍선 팡팡 · 5단계 강아지 키우기.
 */
import { VIEW_W, gridRect, inRect, type Rect } from '../engine/view'
import { circlePath, rrectPath, starPath } from '../engine/shapes'
import { artImage } from '../render/images'
import { paintShape } from '../render/paint'
import {
  UI,
  drawBar,
  drawBubble,
  drawButton,
  drawCta,
  drawPanel,
  drawSky,
  drawStars,
  drawTopBar,
  fillRRect,
  strokeRRect,
  text,
} from '../render/ui'
import {
  BALLOON_STAGES,
  PET_STAGES,
  PET_WISH_TEXT,
  petStageSpec,
  type Balloon,
  type BalloonStage,
  type MinigameProgress,
  type PetAccessory,
  type PetAction,
  type PetState,
} from '../minigame/rules'

// ── 메뉴 화면 배치 ──────────────────────────────────────────────

export const BALLOON_CARD_RECT: Rect = { x: 24, y: 112, w: VIEW_W - 48, h: 184 }
export const PET_CARD_RECT: Rect = { x: 24, y: 314, w: VIEW_W - 48, h: 184 }

export function menuHit(px: number, py: number): 'balloon' | 'pet' | null {
  if (inRect(BALLOON_CARD_RECT, px, py)) return 'balloon'
  if (inRect(PET_CARD_RECT, px, py)) return 'pet'
  return null
}

export function drawMinigameMenu(
  ctx: CanvasRenderingContext2D,
  progress: MinigameProgress,
  muted: boolean,
  stickers: number,
): void {
  drawSky(ctx, 'pink')
  drawTopBar(ctx, '미니게임', muted, { back: '허브', tag: '신나는 놀이 2종', tagIcon: '🎮', stickers })

  // 1. 풍선 팡팡 카드
  drawPanel(ctx, BALLOON_CARD_RECT, 20)
  strokeRRect(ctx, BALLOON_CARD_RECT, 20, '#ff8fc0', 2.5)
  paintShape(ctx, { d: circlePath(80, BALLOON_CARD_RECT.y + 82, 38), fill: '#ffe1ee' })
  text(ctx, '🎈', 80, BALLOON_CARD_RECT.y + 84, { size: 38 })
  text(ctx, '풍선 팡팡', 132, BALLOON_CARD_RECT.y + 50, { size: 19, bold: true, align: 'left' })
  text(ctx, '10단계 하늘 스테이지 도전!', 132, BALLOON_CARD_RECT.y + 78, {
    size: 11,
    color: UI.inkSoft,
    align: 'left',
  })
  text(ctx, `${progress.balloonUnlocked} / ${BALLOON_STAGES.length}단계 열림 · 최고 ${progress.balloonBest}점`, 132, BALLOON_CARD_RECT.y + 102, {
    size: 10.5,
    bold: true,
    color: UI.pink,
    align: 'left',
  })
  drawButton(ctx, { x: 132, y: BALLOON_CARD_RECT.y + 126, w: 170, h: 38 }, '🎈 스테이지 고르기', {
    accent: '#ff8fc0',
    ink: UI.white,
  })

  // 2. 강아지 키우기 카드
  const pSpec = petStageSpec(progress.pet.stage)
  drawPanel(ctx, PET_CARD_RECT, 20)
  strokeRRect(ctx, PET_CARD_RECT, 20, '#7fe3d4', 2.5)
  paintShape(ctx, { d: circlePath(80, PET_CARD_RECT.y + 82, 38), fill: '#dff7f2' })
  text(ctx, '🐶', 80, PET_CARD_RECT.y + 84, { size: 38 })
  text(ctx, '강아지 키우기', 132, PET_CARD_RECT.y + 50, { size: 19, bold: true, align: 'left' })
  text(ctx, '아기부터 왕실 수호견까지 성장!', 132, PET_CARD_RECT.y + 78, {
    size: 11,
    color: UI.inkSoft,
    align: 'left',
  })
  text(ctx, `${pSpec.title} · 돌봄 ${progress.pet.cares}회`, 132, PET_CARD_RECT.y + 102, {
    size: 10.5,
    bold: true,
    color: '#2e9e8f',
    align: 'left',
  })
  drawButton(ctx, { x: 132, y: PET_CARD_RECT.y + 126, w: 170, h: 38 }, '🐶 키우러 가기!', {
    accent: '#59cbb9',
    ink: UI.white,
  })

  drawBubble(ctx, { x: 32, y: 526, w: VIEW_W - 64, h: 42 }, '마음에 드는 놀이를 골라봐요!', '✨')
}

// ── 풍선 팡팡 스테이지 선택 (10단계) ───────────────────────────

export function balloonStageRect(i: number): Rect {
  return gridRect(i, 2, 20, 102, 154, 86, 12, 10)
}

export function balloonStageHit(px: number, py: number, unlocked: number): number | null {
  for (let i = 0; i < BALLOON_STAGES.length; i++) {
    if (!inRect(balloonStageRect(i), px, py)) continue
    const stageNum = i + 1
    return stageNum <= unlocked ? stageNum : null
  }
  return null
}

export function drawBalloonStages(
  ctx: CanvasRenderingContext2D,
  progress: MinigameProgress,
  muted: boolean,
  stickers: number,
): void {
  drawSky(ctx, 'mint')
  drawTopBar(ctx, '풍선 팡팡', muted, {
    back: '목록',
    tag: `스테이지 ${progress.balloonUnlocked} / ${BALLOON_STAGES.length}`,
    tagIcon: '🎈',
    stickers,
  })

  for (let i = 0; i < BALLOON_STAGES.length; i++) {
    const s = BALLOON_STAGES[i]!
    const r = balloonStageRect(i)
    const open = s.stage <= progress.balloonUnlocked
    const stars = progress.balloonStars[s.stage] ?? 0
    fillRRect(ctx, { ...r, y: r.y + 3 }, 14, UI.shadow)
    fillRRect(ctx, r, 14, open ? UI.panel : 'rgba(255,255,255,.45)')
    strokeRRect(ctx, r, 14, open ? '#ff8fc0' : UI.panelLine, open ? 2 : 1.2)

    text(ctx, open ? s.emoji : '🔒', r.x + 26, r.y + 30, { size: 22 })
    text(ctx, `${s.stage}단계`, r.x + 48, r.y + 22, {
      size: 11,
      bold: true,
      align: 'left',
      color: open ? UI.pink : UI.inkDim,
    })
    text(ctx, s.name, r.x + 48, r.y + 39, {
      size: 12,
      bold: true,
      align: 'left',
      color: open ? UI.ink : UI.inkDim,
      maxW: r.w - 56,
    })
    if (open) {
      if (stars > 0) {
        drawStars(ctx, r.x + r.w / 2, r.y + 66, stars, 3, 13)
      } else {
        text(ctx, `목표 ${s.target}개`, r.x + r.w / 2, r.y + 66, {
          size: 10.5,
          bold: true,
          color: UI.inkSoft,
        })
      }
    } else {
      text(ctx, '이전 단계 완료 시 열림', r.x + r.w / 2, r.y + 66, {
        size: 9.5,
        color: UI.inkDim,
      })
    }
  }
}

// ── 풍선 팡팡 플레이 화면 ──────────────────────────────────────

export const BALLOON_NEXT_RECT: Rect = { x: 64, y: 392, w: 232, h: 48 }
export const BALLOON_RETRY_RECT: Rect = { x: 84, y: 448, w: 192, h: 38 }

export type BalloonView = {
  spec: BalloonStage
  balloons: readonly Balloon[]
  popped: number
  score: number
  combo: number
  remainMs: number
  done: boolean
  cleared: boolean
  stars: number
  hasNext: boolean
  muted: boolean
  stickers: number
}

export function drawBalloonGame(ctx: CanvasRenderingContext2D, v: BalloonView, tick: number): void {
  drawSky(ctx, v.spec.sky)

  // 구름 장식
  const drift = (tick * 0.25) % (VIEW_W + 80)
  for (const [cx, cy, r] of [
    [drift % (VIEW_W + 80) - 40, 148, 26],
    [(drift + 170) % (VIEW_W + 80) - 40, 210, 22],
    [(drift + 290) % (VIEW_W + 80) - 40, 320, 28],
  ] as const) {
    paintShape(ctx, { d: circlePath(cx, cy, r), fill: 'rgba(255,255,255,.55)' })
    paintShape(ctx, { d: circlePath(cx + r * 0.7, cy + 4, r * 0.75), fill: 'rgba(255,255,255,.55)' })
    paintShape(ctx, { d: circlePath(cx - r * 0.7, cy + 5, r * 0.7), fill: 'rgba(255,255,255,.55)' })
  }

  // 종료 시에는 잔류 풍선을 절대 그리지 않는다
  if (!v.done) {
    for (const b of v.balloons) {
      drawOneBalloon(ctx, b, tick)
    }
  }

  // 상단 HUD
  const sec = Math.max(0, Math.ceil(v.remainMs / 1000))
  drawTopBar(ctx, `${v.spec.stage}단계 ${v.spec.name}`, v.muted, {
    back: '단계',
    tag: `🎈 ${v.popped}/${v.spec.target}  ·  ⏱️ ${sec}초`,
    tagIcon: v.spec.emoji,
    stickers: v.stickers,
  })

  // 하단 목표·시간 진행 막대
  const barBox: Rect = { x: 20, y: 576, w: VIEW_W - 40, h: 48 }
  drawPanel(ctx, barBox, 16)
  text(ctx, `목표 ${v.popped}/${v.spec.target}`, barBox.x + 14, barBox.y + 16, {
    size: 10,
    bold: true,
    align: 'left',
  })
  drawBar(
    ctx,
    { x: barBox.x + 84, y: barBox.y + 11, w: barBox.w - 98, h: 10 },
    Math.min(1, v.popped / v.spec.target),
    '#ff8fc0',
  )
  text(ctx, `시간 ${sec}초`, barBox.x + 14, barBox.y + 34, {
    size: 10,
    bold: true,
    align: 'left',
    color: sec <= 5 ? UI.pink : UI.inkSoft,
  })
  drawBar(
    ctx,
    { x: barBox.x + 84, y: barBox.y + 29, w: barBox.w - 98, h: 10 },
    Math.max(0, v.remainMs / v.spec.durationMs),
    sec <= 5 ? UI.pink : UI.green,
  )

  if (v.combo >= 3 && !v.done) {
    text(ctx, `🔥 ${v.combo} 연속!`, VIEW_W / 2, 102, {
      size: 14,
      bold: true,
      color: UI.pink,
      stroke: UI.white,
      strokeW: 3,
    })
  }

  // 스테이지 결과 팝업
  if (v.done) {
    fillRRect(ctx, { x: 0, y: 0, w: VIEW_W, h: 640 }, 0, 'rgba(42,20,56,.36)')
    const card: Rect = { x: 34, y: 158, w: VIEW_W - 68, h: 344 }
    drawPanel(ctx, card, 22)
    strokeRRect(ctx, card, 22, v.cleared ? UI.gold : '#ff9ec7', 3)
    text(
      ctx,
      v.cleared ? `🎉 ${v.spec.stage}단계 클리어!` : '⏰ 아쉬워요! 한 번 더!',
      VIEW_W / 2,
      card.y + 38,
      { size: 19, bold: true, color: UI.ink },
    )
    drawStars(ctx, VIEW_W / 2, card.y + 82, v.stars, 3, 24)
    text(ctx, `${v.score}점`, VIEW_W / 2, card.y + 132, {
      size: 30,
      bold: true,
      color: UI.pink,
    })
    text(
      ctx,
      v.cleared
        ? `풍선 ${v.popped}개 모두 팡팡!`
        : `풍선 ${v.popped} / ${v.spec.target}개 터뜨렸어요`,
      VIEW_W / 2,
      card.y + 168,
      { size: 12.5, bold: true, color: UI.inkSoft },
    )
    if (v.cleared && v.hasNext) {
      drawCta(ctx, BALLOON_NEXT_RECT, `🎈 ${v.spec.stage + 1}단계 도전!`)
      drawButton(ctx, BALLOON_RETRY_RECT, '↺ 이 단계 다시 하기', { accent: UI.cream, size: 12 })
    } else {
      drawCta(ctx, BALLOON_NEXT_RECT, v.cleared ? '🏆 모든 단계 완료! 다시 하기' : '🎈 다시 도전하기!')
    }
  }
}

function drawOneBalloon(ctx: CanvasRenderingContext2D, b: Balloon, tick: number): void {
  const sway = Math.sin(b.swayPhase + tick * 0.03) * 3
  ctx.save()
  ctx.strokeStyle = 'rgba(120,90,130,.5)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(b.x, b.y + b.r * 1.12)
  ctx.quadraticCurveTo(b.x + sway, b.y + b.r * 1.55, b.x - sway * 0.6, b.y + b.r * 2.0)
  ctx.stroke()

  ctx.translate(b.x, b.y)
  ctx.scale(1, 1.14)
  ctx.fillStyle = b.color
  ctx.beginPath()
  ctx.arc(0, 0, b.r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = b.kind === 'rainbow' ? '#ffd54a' : 'rgba(255,255,255,.85)'
  ctx.lineWidth = b.kind === 'rainbow' ? 3 : 2
  ctx.stroke()

  ctx.fillStyle = 'rgba(255,255,255,.45)'
  ctx.beginPath()
  ctx.ellipse(-b.r * 0.34, -b.r * 0.34, b.r * 0.2, b.r * 0.34, -0.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  paintShape(ctx, {
    d: `M${b.x - 4},${b.y + b.r * 1.12}L${b.x + 4},${b.y + b.r * 1.12}L${b.x},${b.y + b.r * 1.02}Z`,
    fill: b.color,
  })

  if (b.kind === 'star') {
    paintShape(ctx, { d: starPath(b.x, b.y, 10, 4.5), fill: UI.white })
  } else if (b.kind === 'heart') {
    text(ctx, '💖', b.x, b.y + 1, { size: 16 })
  } else if (b.kind === 'rainbow') {
    text(ctx, '🌈', b.x, b.y + 1, { size: 17 })
  }
}

// ── 강아지 키우기 화면 (5단계 성장) ────────────────────────────

export const PET_GROWTH_RECT: Rect = { x: 18, y: 84, w: VIEW_W - 36, h: 48 }
export const PET_STAGE_RECT: Rect = { x: 18, y: 138, w: VIEW_W - 36, h: 242 }
export const PET_GAUGE_RECT: Rect = { x: 18, y: 386, w: VIEW_W - 36, h: 86 }

export const PET_BTN_FEED: Rect = { x: 18, y: 478, w: 102, h: 66 }
export const PET_BTN_BATH: Rect = { x: 129, y: 478, w: 102, h: 66 }
export const PET_BTN_PLAY: Rect = { x: 240, y: 478, w: 102, h: 66 }
export const PET_BTN_SLEEP: Rect = { x: 18, y: 552, w: 102, h: 66 }
export const PET_BTN_TRICK: Rect = { x: 129, y: 552, w: 102, h: 66 }
export const PET_BTN_DRESS: Rect = { x: 240, y: 552, w: 102, h: 66 }

export function petHit(px: number, py: number): PetAction | null {
  if (inRect(PET_BTN_FEED, px, py)) return 'feed'
  if (inRect(PET_BTN_BATH, px, py)) return 'bath'
  if (inRect(PET_BTN_PLAY, px, py)) return 'play'
  if (inRect(PET_BTN_SLEEP, px, py)) return 'sleep'
  if (inRect(PET_BTN_TRICK, px, py)) return 'trick'
  if (inRect(PET_BTN_DRESS, px, py)) return 'dress'
  if (inRect(PET_STAGE_RECT, px, py)) return 'pet'
  return null
}

export type PetView = {
  pet: PetState
  toast: string | null
  muted: boolean
  stickers: number
}

export function drawPetCareGame(ctx: CanvasRenderingContext2D, v: PetView, tick: number): void {
  drawSky(ctx, 'sunset')
  const spec = petStageSpec(v.pet.stage)
  drawTopBar(ctx, '강아지 키우기', v.muted, {
    back: '목록',
    tag: `${spec.emoji} ${spec.title}`,
    tagIcon: '🐶',
    stickers: v.stickers,
  })

  // 1. 성장 단계 & 경험치 바
  drawPanel(ctx, PET_GROWTH_RECT, 14)
  const expRatio = spec.needExp > 0 ? Math.min(1, v.pet.exp / spec.needExp) : 1
  text(ctx, `${spec.title} · ${spec.subtitle}`, PET_GROWTH_RECT.x + 12, PET_GROWTH_RECT.y + 15, {
    size: 10.5,
    bold: true,
    align: 'left',
  })
  text(
    ctx,
    spec.needExp > 0 ? `성장 ${v.pet.exp}/${spec.needExp}` : '최고 성장 달성! 👑',
    PET_GROWTH_RECT.x + PET_GROWTH_RECT.w - 12,
    PET_GROWTH_RECT.y + 15,
    { size: 10, bold: true, align: 'right', color: UI.pink },
  )
  drawBar(
    ctx,
    { x: PET_GROWTH_RECT.x + 12, y: PET_GROWTH_RECT.y + 29, w: PET_GROWTH_RECT.w - 24, h: 10 },
    expRatio,
    UI.gold,
  )

  // 2. 놀이방 무대
  drawPanel(ctx, PET_STAGE_RECT, 20)
  ctx.save()
  ctx.beginPath()
  ctx.clip(new Path2D(rrectPath(PET_STAGE_RECT.x, PET_STAGE_RECT.y, PET_STAGE_RECT.w, PET_STAGE_RECT.h, 20)))
  fillRRect(
    ctx,
    { x: PET_STAGE_RECT.x, y: PET_STAGE_RECT.y + 152, w: PET_STAGE_RECT.w, h: 92 },
    0,
    v.pet.mood === 'sleep' ? '#e2dcf5' : '#ffe7f1',
  )
  ctx.fillStyle = 'rgba(255,143,192,.22)'
  ctx.beginPath()
  ctx.ellipse(VIEW_W / 2, PET_STAGE_RECT.y + 198, 108, 26, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 부탁 / 상태 말풍선
  const msg = v.toast ?? PET_WISH_TEXT[v.pet.wish]
  drawBubble(ctx, { x: 34, y: PET_STAGE_RECT.y + 10, w: VIEW_W - 68, h: 34 }, msg, v.toast ? '✨' : '💭')

  // 성장 단계별 크기 & 모션이 적용된 강아지
  const cx = VIEW_W / 2
  const bob =
    v.pet.mood === 'play' || v.pet.mood === 'trick' || v.pet.mood === 'levelup'
      ? -Math.abs(Math.sin(tick * 0.24)) * 20
      : v.pet.mood === 'sleep'
        ? Math.sin(tick * 0.05) * 2
        : Math.sin(tick * 0.08) * 3
  const baseW = 114 * spec.scale
  const baseH = 104 * spec.scale
  const cy = PET_STAGE_RECT.y + 196 - baseH / 2 + bob

  // 왕실 수호견(Lv.5) 오라
  if (v.pet.stage >= PET_STAGES.length - 1) {
    paintShape(ctx, {
      d: circlePath(cx, cy, baseW * 0.56 + Math.sin(tick * 0.1) * 3),
      fill: 'rgba(255, 224, 110, 0.28)',
    })
  }

  ctx.save()
  ctx.translate(cx, cy)
  if (v.pet.mood === 'trick') ctx.rotate(Math.sin(tick * 0.35) * 0.22)
  else if (v.pet.mood === 'sleep') ctx.rotate(-0.12)
  const img = artImage('room-puppy')
  if (img) {
    ctx.drawImage(img, -baseW / 2, -baseH / 2, baseW, baseH)
  } else {
    text(ctx, '🐶', 0, 0, { size: 64 * spec.scale })
  }
  drawPetAccessory(ctx, v.pet.accessory, baseW, baseH)
  ctx.restore()

  // 액션 연출
  if (v.pet.mood === 'eat') {
    text(ctx, v.pet.stage === 0 ? '🍼' : '🍖', cx + baseW * 0.52, cy + 16 + Math.sin(tick * 0.3) * 4, { size: 26 })
  } else if (v.pet.mood === 'bath') {
    for (let i = 0; i < 5; i++) {
      const bx = cx - 44 + i * 22
      const by = cy - 22 - ((tick * 1.4 + i * 17) % 36)
      paintShape(ctx, { d: circlePath(bx, by, 6 + (i % 2) * 3), fill: 'rgba(180,235,255,.78)', stroke: UI.white, lw: 1.4 })
    }
  } else if (v.pet.mood === 'play') {
    const ballY = cy + 18 - Math.abs(Math.sin(tick * 0.26)) * 40
    text(ctx, '🎾', cx + 56, ballY, { size: 24 })
  } else if (v.pet.mood === 'sleep') {
    const zFloat = Math.sin(tick * 0.08) * 4
    text(ctx, 'Z z', cx + 38, cy - baseH * 0.42 + zFloat, { size: 16, bold: true, color: '#7a62a8' })
  } else if (v.pet.mood === 'trick') {
    text(ctx, v.pet.trickName || '재주 성공!', cx, cy - baseH * 0.56, {
      size: 14,
      bold: true,
      color: UI.pink,
      stroke: UI.white,
      strokeW: 3,
    })
  } else if (v.pet.mood === 'love' || v.pet.mood === 'levelup') {
    for (let i = 0; i < 3; i++) {
      const hy = cy - 28 - ((tick * 1.2 + i * 14) % 30)
      text(ctx, v.pet.mood === 'levelup' ? '🌟' : '💖', cx - 30 + i * 30, hy, { size: 18 })
    }
  }

  text(
    ctx,
    `강아지를 톡톡 쓰다듬어 보세요! · 부탁을 들어주면 보너스 성장!`,
    VIEW_W / 2,
    PET_STAGE_RECT.y + PET_STAGE_RECT.h - 12,
    { size: 9.5, color: UI.inkSoft },
  )

  // 3. 4대 상태 게이지 (2x2 컴팩트 그리드)
  drawPanel(ctx, PET_GAUGE_RECT, 14)
  const gauges: readonly [string, number, string, number, number][] = [
    ['🍖 배부름', Math.round(v.pet.hunger), '#ff9f68', 0, 0],
    ['🛁 깨끗함', Math.round(v.pet.clean), '#66d1ff', 1, 0],
    ['💗 즐거움', Math.round(v.pet.happy), '#ff7eb6', 0, 1],
    ['💤 기운', Math.round(v.pet.energy), '#a88ef0', 1, 1],
  ]
  const colW = (PET_GAUGE_RECT.w - 24) / 2
  for (const [label, val, color, col, row] of gauges) {
    const gx = PET_GAUGE_RECT.x + 12 + col * colW
    const gy = PET_GAUGE_RECT.y + 18 + row * 38
    text(ctx, label, gx, gy, { size: 10.5, bold: true, align: 'left' })
    text(ctx, `${val}%`, gx + colW - 10, gy, { size: 10, bold: true, align: 'right', color: UI.inkSoft })
    drawBar(ctx, { x: gx, y: gy + 10, w: colW - 10, h: 9 }, val / 100, color)
  }

  // 4. 6개 돌봄·성장 액션 버튼 (현재 부탁에 해당하는 버튼은 금색 테두리 강조!)
  const btns: readonly [Rect, string, string, string, boolean][] = [
    [PET_BTN_FEED, v.pet.stage === 0 ? '🍼' : '🍖', v.pet.stage === 0 ? '우유 주기' : '밥 주기', '#ffd7a8', v.pet.wish === 'feed'],
    [PET_BTN_BATH, '🛁', '거품 목욕', '#bfeaff', v.pet.wish === 'bath'],
    [PET_BTN_PLAY, '🎾', '공놀이', '#ffc6e0', v.pet.wish === 'play'],
    [PET_BTN_SLEEP, '🛏️', '낮잠 재우기', '#dcd0ff', v.pet.wish === 'sleep'],
    [PET_BTN_TRICK, '🎪', '재주 연습', '#c8f5dc', v.pet.wish === 'trick'],
    [PET_BTN_DRESS, '🎀', '꾸미기', '#fff0b8', false],
  ]
  for (const [r, icon, label, bg, highlight] of btns) {
    drawButton(ctx, r, '', { accent: bg, radius: 14, active: highlight })
    if (highlight) strokeRRect(ctx, r, 14, UI.goldDeep, 2.5)
    text(ctx, icon, r.x + r.w / 2, r.y + 24, { size: 23 })
    text(ctx, label, r.x + r.w / 2, r.y + 50, { size: 10.5, bold: true, color: UI.ink })
  }
}

function drawPetAccessory(ctx: CanvasRenderingContext2D, acc: PetAccessory, w: number, h: number): void {
  if (acc === 'none') return
  if (acc === 'ribbon') text(ctx, '🎀', 0, -h * 0.42, { size: 18 })
  else if (acc === 'scarf') text(ctx, '🧣', 0, h * 0.14, { size: 18 })
  else if (acc === 'flower') text(ctx, '🌸', -w * 0.14, -h * 0.44, { size: 20 })
  else if (acc === 'crown') text(ctx, '👑', 0, -h * 0.5, { size: 24 })
}
