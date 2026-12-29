/**
 * 공주 인형의 집 — 자유 놀이 + 멀티 룸 + 리아 풀 모션 + 소품 안기/기믹.
 *
 * - 가구를 고르고 방을 두드리면 놓인다. 놓인 가구는 끌어서 옮기거나 짧게 두드려 기믹을 켠다.
 * - 곰인형·강아지·풍선·케이크를 리아에게 끌어다 주면 품에 안고 다니며, 품을 두드리면 내려놓는다.
 * - 리아를 침대 위에 놓으면 이불 덮고 잠자고, 왕좌에 앉고, 케이크를 먹고, 거울 앞에서 반짝인다.
 */
import { josa } from '../engine/hangul'
import { createRng, type Rng } from '../engine/rng'
import { burst, stepParticles, type Particle } from '../engine/particles'
import type { Expression } from '../doll/body'
import { FURNITURE, furnitureOf, type FurnitureKind } from '../room/items'
import {
  DEFAULT_DOLL_POS,
  ROOMS,
  clampDoll,
  hitDoll,
  hitHeldProp,
  isFull,
  isHoldable,
  moveTo,
  nearbyFurniture,
  pickAt,
  place,
  removeAt,
  toggleAt,
  type DollPos,
  type DollPose,
  type Placed,
} from '../room/rules'
import { drawParticles } from '../render/effects'
import { backHit } from '../render/ui'
import {
  PER_PAGE,
  ROOM_RECT,
  drawRoomScreen,
  pageCountOf,
  roomHit,
} from '../ui/roomScreen'
import type { Audio } from '../core/audio'
import type { Store } from './store'
import type { GameApp } from './types'

const DRAG_THRESHOLD = 5

/** 리아가 가구 근처에 갔을 때의 포즈와 반응 */
function dollReaction(kind: FurnitureKind): { msg: string; expr: Expression; pose: DollPose; sfx: string } {
  switch (kind) {
    case 'bed':
      return { msg: '이불 덮고 코~ 잠들었어요 💤', expr: 'sleep', pose: 'sleep', sfx: 'page' }
    case 'throne':
      return { msg: '작은 왕좌에 멋지게 앉았어요 👑', expr: 'sparkle', pose: 'sit', sfx: 'star' }
    case 'cake':
      return { msg: '딸기 케이크 냠냠! 달콤해요 🎂', expr: 'happy', pose: 'eat', sfx: 'sparkle' }
    case 'teatable':
      return { msg: '향긋한 공주 티타임이에요 🫖', expr: 'happy', pose: 'eat', sfx: 'sparkle' }
    case 'puppy':
      return { msg: '강아지를 품에 꼭 안았어요 💕', expr: 'happy', pose: 'hold', sfx: 'wear' }
    case 'teddy':
      return { msg: '곰인형을 품에 꼭 안았어요 🧸', expr: 'happy', pose: 'hold', sfx: 'wear' }
    case 'balloon':
      return { msg: '풍선을 손에 꼭 쥐었어요 🎈', expr: 'surprise', pose: 'hold', sfx: 'sparkle' }
    case 'vanity':
    case 'mirror':
    case 'wardrobe':
      return { msg: '거울 속 공주님이 반짝반짝 ✨', expr: 'sparkle', pose: 'admire', sfx: 'magic' }
    case 'plant':
      return { msg: '꽃 화분에서 좋은 향기가 나요 🌸', expr: 'happy', pose: 'admire', sfx: 'sparkle' }
    default:
      return { msg: '방 구경이 정말 재미있어요 ✨', expr: 'sparkle', pose: 'idle', sfx: 'tap' }
  }
}

/** 가구를 짧게 두드려 켰을 때의 안내 */
function toggleMessage(kind: FurnitureKind, on: boolean): { msg: string; sfx: string } {
  if (!on) return { msg: `${furnitureOf(kind)?.name ?? '가구'} 효과를 껐어요`, sfx: 'tap' }
  switch (kind) {
    case 'lamp':
    case 'chandelier':
      return { msg: '따뜻한 불빛이 반짝 켜졌어요 💡', sfx: 'sparkle' }
    case 'cake':
      return { msg: '케이크 촛불에 불이 붙었어요 🕯️', sfx: 'magic' }
    case 'puppy':
      return { msg: '강아지가 꼬리를 살랑살랑! 💕', sfx: 'wear' }
    case 'teddy':
      return { msg: '곰인형이 방긋 웃어 주어요 🧸', sfx: 'wear' }
    case 'teatable':
      return { msg: '따끈한 차에서 김이 모락모락 🫖', sfx: 'sparkle' }
    case 'curtain':
      return { msg: '창문으로 햇살이 들어와요 ☀️', sfx: 'magic' }
    case 'balloon':
      return { msg: '풍선이 통통 춤을 춰요 🎈', sfx: 'sparkle' }
    default:
      return { msg: `${furnitureOf(kind)?.name ?? '가구'}에서 반짝임이 피어올라요 ✨`, sfx: 'sparkle' }
  }
}

export function createRoomApp(store: Store, audio: Audio): GameApp {
  let picked: FurnitureKind | null = null
  let selected: number | null = null
  let page = 0
  let dragging = false
  let draggingDoll = false
  let dragStart = { x: 0, y: 0 }
  let moved = false
  let doll: DollPos = { ...DEFAULT_DOLL_POS }
  let pose: DollPose = store.held() ? 'hold' : 'idle'
  let expr: Expression = 'happy'
  let exprMs = 0
  let particles: Particle[] = []
  let message = '리아를 침대·인형으로 끌어 놀아봐요'
  let messageMs = 0
  /** "다치우기" 를 한 번 눌렀는가 */
  let clearArmed = false
  let seed = 31337
  const rngNext = (): Rng => createRng((seed = (seed * 1664525 + 1013904223) >>> 0))

  function say(msg: string, ms = 2.6): void {
    message = msg
    messageMs = ms
  }

  function showExpr(next: Expression, ms = 2.2): void {
    expr = next
    exprMs = ms
  }

  function pop(x: number, y: number, kinds: ('sparkle' | 'heart' | 'star')[] = ['sparkle']): void {
    particles = [...particles, ...burst(rngNext(), ROOM_RECT.x + x, ROOM_RECT.y + y, 10, kinds)]
  }

  function dropHeldToFloor(): void {
    const kind = store.held()
    if (!kind) return
    if (isFull(store.room())) {
      audio.play('tap')
      say('방이 가득 찼어요 — 하나를 치우고 내려놓아요')
      return
    }
    pose = 'idle'
    store.setRoom(place(store.room(), kind, doll.x - 28, doll.y))
    store.setHeld(null)
    audio.play('place')
    say(`${josa(furnitureOf(kind)?.name ?? '소품', '을/를')} 바닥에 내려놓았어요`)
  }

  function holdFromFloor(index: number): void {
    const target = store.room()[index]
    if (!target || !isHoldable(target.kind)) return
    let next = removeAt(store.room(), index)
    const before = store.held()
    if (before) next = place(next, before, doll.x - 32, doll.y)
    store.setHeld(target.kind)
    store.setRoom(next)
    pose = 'hold'
    const r = dollReaction(target.kind)
    showExpr(r.expr)
    audio.play(r.sfx)
    pop(doll.x, doll.y - 64, ['heart', 'sparkle'])
    say(`${r.msg} (품을 누르면 내려놓아요)`)
  }

  function put(x: number, y: number): void {
    if (!picked) {
      say('아래에서 가구를 고르거나 리아를 옮겨봐요')
      audio.play('tap')
      return
    }
    const full = isFull(store.room())
    store.setRoom(place(store.room(), picked, x, y))
    selected = store.room().length - 1
    audio.play('place')
    const f = furnitureOf(picked)
    if (full) say('자리가 없어 가장 먼저 놓은 걸 치웠어요')
    else say(`${josa(f?.name ?? '가구', '을/를')} 놓았어요 — 두드리면 반응해요`)
  }

  return {
    screen: () => 'room',

    enter(): void {
      particles = []
      selected = null
      dragging = false
      draggingDoll = false
      clearArmed = false
      if (pose === 'sleep' || pose === 'sit') pose = store.held() ? 'hold' : 'idle'
      expr = 'happy'
      exprMs = 0
      say('리아를 침대·인형으로 끌어 놀아봐요')
    },

    update(dt: number): void {
      particles = stepParticles(particles, dt)
      if (exprMs > 0 && pose !== 'sleep') {
        exprMs -= dt
        if (exprMs <= 0) expr = 'happy'
      }
      if (messageMs > 0) {
        messageMs -= dt
        if (messageMs <= 0) {
          message = '리아를 침대·인형으로 끌어 놀아봐요'
          clearArmed = false
        }
      }
    },

    render(ctx: CanvasRenderingContext2D, tick: number): void {
      drawRoomScreen(ctx, {
        roomId: store.roomId(),
        layout: store.room(),
        picked,
        selected,
        page,
        outfit: store.outfit(),
        tints: store.tints(),
        resolve: store.resolve,
        muted: audio.muted(),
        stickers: store.stickerCount(),
        message,
        doll,
        pose,
        held: store.held(),
        expr,
        draggingDoll,
        tick,
      })
      drawParticles(ctx, particles)
    },

    pointerDown(px: number, py: number): 'hub' | null {
      if (backHit(px, py)) {
        audio.play('tap')
        return 'hub'
      }
      const act = roomHit(px, py)
      if (!act) return null

      switch (act.kind) {
        case 'roomTab': {
          store.setRoomId(act.id)
          selected = null
          dragging = false
          draggingDoll = false
          clearArmed = false
          // 방을 옮기면 자던·앉던 포즈는 풀고, 품에 안은 인형은 그대로 데려간다
          pose = store.held() ? 'hold' : 'idle'
          expr = 'happy'
          audio.play('page')
          const r = ROOMS.find((item) => item.id === act.id)
          say(`${r?.emoji ?? ''} ${r?.name ?? '방'}으로 이동했어요`)
          break
        }
        case 'room': {
          // 품에 안은 소품을 직접 탭하면 바닥에 내려놓기
          if (store.held() && pose !== 'sleep' && hitHeldProp(doll, act.x, act.y)) {
            dropHeldToFloor()
            break
          }
          const hit = pickAt(store.room(), act.x, act.y)
          const hitFront = hit !== null && store.room()[hit]!.y > doll.y && pose !== 'sleep'
          if (!hitFront && hitDoll(doll, act.x, act.y, pose)) {
            draggingDoll = true
            selected = null
            dragStart = { x: act.x, y: act.y }
            moved = false
            pose = 'walk'
            expr = 'happy'
            audio.play('tap')
            say('침대·왕좌·인형 쪽으로 데려가 봐요')
            break
          }
          if (hit !== null) {
            selected = hit
            dragging = true
            dragStart = { x: act.x, y: act.y }
            moved = false
            audio.play('tap')
            const f = furnitureOf(store.room()[hit]!.kind)
            say(
              isHoldable(store.room()[hit]!.kind)
                ? `${f?.name ?? '소품'} — 리아에게 끌어다 안겨줘요`
                : `${f?.name ?? '가구'} — 끌어서 옮기거나 두드려요`,
            )
            break
          }
          put(act.x, act.y)
          break
        }
        case 'palette': {
          const f = FURNITURE[page * PER_PAGE + act.index]
          if (!f) break
          picked = picked === f.kind ? null : f.kind
          selected = null
          audio.play('tap')
          say(picked ? `${f.name} — 방을 두드려 놓아요` : '가구 고르기를 그만뒀어요')
          break
        }
        case 'page':
          page = (page + act.dir + pageCountOf()) % pageCountOf()
          audio.play('page')
          break
        case 'trash': {
          if (selected === null) {
            audio.play('tap')
            say('치울 가구를 방에서 골라주세요')
            break
          }
          const p: Placed | undefined = store.room()[selected]
          store.setRoom(removeAt(store.room(), selected))
          if (p) pop(p.x, p.y - 16, ['sparkle'])
          if (p && (p.kind === 'bed' || p.kind === 'throne')) pose = store.held() ? 'hold' : 'idle'
          selected = null
          audio.play('poof')
          say('치웠어요')
          break
        }
        case 'clear':
          if (store.room().length === 0) {
            audio.play('tap')
            break
          }
          if (!clearArmed) {
            clearArmed = true
            audio.play('tap')
            say('이 방을 정말 다 치울까요? 한 번 더 누르세요')
            break
          }
          store.setRoom([])
          selected = null
          clearArmed = false
          pose = store.held() ? 'hold' : 'idle'
          expr = 'happy'
          audio.play('poof')
          say('방을 비웠어요')
          break
      }
      return null
    },

    pointerMove(px: number, py: number): void {
      const rx = px - ROOM_RECT.x
      const ry = py - ROOM_RECT.y
      if (draggingDoll) {
        if (Math.hypot(rx - dragStart.x, ry - dragStart.y) > DRAG_THRESHOLD) moved = true
        doll = clampDoll(rx, ry)
        pose = 'walk'
        return
      }
      if (!dragging || selected === null) return
      if (Math.hypot(rx - dragStart.x, ry - dragStart.y) > DRAG_THRESHOLD) moved = true
      store.setRoom(moveTo(store.room(), selected, rx, ry))
    },

    pointerUp(): void {
      if (draggingDoll) {
        draggingDoll = false
        const near = nearbyFurniture(store.room(), doll)
        if (near) {
          const { index, item } = near
          // 곰인형·강아지·풍선 근처에 가면 품에 꼭 안는다
          if ((item.kind === 'teddy' || item.kind === 'puppy' || item.kind === 'balloon') && !store.held()) {
            holdFromFloor(index)
            return
          }
          const r = dollReaction(item.kind)
          pose = r.pose
          if (item.kind === 'bed') {
            // 침대 위치에 맞춰 눕기
            doll = clampDoll(item.x, item.y)
            expr = 'sleep'
          } else if (item.kind === 'throne') {
            doll = clampDoll(item.x, item.y)
            showExpr(r.expr)
          } else {
            showExpr(r.expr)
          }
          audio.play(r.sfx)
          pop(doll.x, doll.y - 58, r.expr === 'sparkle' ? ['star', 'sparkle'] : ['heart', 'sparkle'])
          say(r.msg)
          return
        }
        pose = store.held() ? 'hold' : 'idle'
        if (!moved) {
          showExpr('sparkle')
          audio.play('sparkle')
          pop(doll.x, doll.y - 72, ['heart', 'sparkle'])
          say('리아가 방긋 웃으며 인사해요 ✨')
        }
        return
      }

      if (dragging && selected !== null) {
        const idx = selected
        dragging = false
        const p = store.room()[idx]
        // 안을 수 있는 소품을 리아에게 끌어다 놓으면 품에 안기!
        if (moved && p && isHoldable(p.kind) && pose !== 'sleep' && hitDoll(doll, p.x, p.y - 12, pose)) {
          selected = null
          holdFromFloor(idx)
          return
        }
        if (!moved) {
          const next = toggleAt(store.room(), idx)
          store.setRoom(next)
          const toggled = next[idx]
          if (toggled) {
            const t = toggleMessage(toggled.kind, Boolean(toggled.active))
            audio.play(t.sfx)
            if (toggled.active) {
              pop(toggled.x, toggled.y - 28, toggled.kind === 'puppy' || toggled.kind === 'teddy' ? ['heart'] : ['sparkle'])
            }
            say(t.msg)
          }
        }
      }
    },

    key(code: string): void {
      if (code === 'Backspace' && selected !== null) {
        store.setRoom(removeAt(store.room(), selected))
        selected = null
      }
    },

    escape(): 'hub' | 'stay' {
      return 'hub'
    },

    blur(): void {
      dragging = false
      draggingDoll = false
      if (pose === 'walk') pose = store.held() ? 'hold' : 'idle'
    },

    label(): string {
      const n = store.totalRoomItems()
      return n === 0 ? '아직 빈 집이에요' : `놓은 가구 ${n}개`
    },

    track: () => 'closet',
  }
}
