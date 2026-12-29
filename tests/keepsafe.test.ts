/**
 * 아이가 만든 것이 말없이 사라지지 않는지 보는 검사.
 *
 * 새로고침(createStore 를 다시 부르기)·도중에 나가기·가득 찬 방처럼
 * 평소 놀이에서는 잘 안 밟는 길만 모았다.
 */
import { describe, expect, it, vi } from 'vitest'

const mem = new Map<string, string>()
vi.stubGlobal('window', {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v)
    },
  },
})

const { createStore } = await import('../src/apps/store')
const { createRoomApp } = await import('../src/apps/roomApp')
const { sanitizeOutfit } = await import('../src/closet/state')
const { itemById } = await import('../src/doll/wardrobe')
const { SLOTS } = await import('../src/doll/custom')
const { STAGE, slotPoint } = await import('../src/ui/crownScreen')
const { ROOM_RECT } = await import('../src/ui/roomScreen')
const { DEFAULT_DOLL_POS, MAX_ITEMS } = await import('../src/room/rules')

type Store = ReturnType<typeof createStore>

const silentAudio = {
  play: () => {},
  setMuted: () => {},
  muted: () => false,
  unlock: () => {},
  resume: async () => {},
  startBgm: () => {},
  stopBgm: () => {},
  state: () => 'none',
}

function newStore(): Store {
  mem.clear()
  return createStore()
}

const bed = { kind: 'bed' as const, x: 100, y: 300 }
const lamps = (n: number) => Array.from({ length: n }, () => ({ kind: 'lamp' as const, x: 300, y: 300 }))

describe('왕관 공방 확대 화면', () => {
  it('보석 칸이 모두 작업대 안, 안내 띠 위에 있다', () => {
    for (let i = 0; i < SLOTS.length; i++) {
      const [x, y] = slotPoint(i)
      expect(x).toBeGreaterThan(STAGE.x + 7)
      expect(x).toBeLessThan(STAGE.x + STAGE.w - 7)
      expect(y).toBeGreaterThan(STAGE.y + 7)
      expect(y).toBeLessThan(STAGE.y + STAGE.h - 28 - 7)
    }
  })

  it('이웃한 칸이 손가락으로 고를 만큼 떨어져 있다', () => {
    for (let i = 1; i < SLOTS.length; i++) {
      const [ax, ay] = slotPoint(i - 1)
      const [bx, by] = slotPoint(i)
      expect(Math.hypot(bx - ax, by - ay)).toBeGreaterThan(12)
    }
  })
})

/** 6등신으로 바꾸면서 없어진 아이디 전부 */
const REMOVED: Record<string, string[]> = {
  hair: ['hair-short', 'hair-side', 'hair-mini-bun', 'hair-side-long', 'hair-big-bun', 'hair-long-wave', 'hair-curly-bob'],
  crown: ['crown-violet-flowers', 'crown-gold-flowers', 'crown-hibiscus', 'crown-red-band', 'crown-bunny-ears', 'crown-antlers', 'hat-party-1', 'hat-party-2'],
  shoes: ['shoes-party-green', 'shoes-party-yellow', 'shoes-pink-socks', 'shoes-black'],
  necklace: ['neck-party-1', 'neck-party-2'],
  gloves: ['bracelet-1', 'bracelet-2', 'bracelet-3', 'bracelet-4'],
  wings: ['wing-glass'],
  earrings: ['ear-ring-silver', 'ear-party-1', 'ear-party-4'],
  wand: ['pet-bunny', 'surfboard'],
}

describe('옛 코디 이어받기', () => {
  it('없어진 아이템은 같은 칸의 새 아이템으로 바뀐다', () => {
    for (const [cat, ids] of Object.entries(REMOVED)) {
      for (const id of ids) {
        const next = (sanitizeOutfit({ [cat]: id }) as Record<string, string>)[cat]
        expect(itemById(next)?.cat, id).toBe(cat)
      }
    }
  })

  it('아예 모르는 아이디는 여전히 버린다', () => {
    expect(sanitizeOutfit({ hair: 'hair-nope', crown: 'toString' })).toEqual({})
  })
})

describe('품에 안은 소품', () => {
  function holdTeddy(store: Store): ReturnType<typeof createRoomApp> {
    const app = createRoomApp(store, silentAudio)
    app.enter()
    const [x, y] = [ROOM_RECT.x + DEFAULT_DOLL_POS.x, ROOM_RECT.y + DEFAULT_DOLL_POS.y - 40]
    app.pointerDown(x, y)
    app.pointerUp(x, y)
    return app
  }
  const teddy = { kind: 'teddy' as const, x: DEFAULT_DOLL_POS.x, y: DEFAULT_DOLL_POS.y }
  const tapHeld = (app: ReturnType<typeof createRoomApp>): void => {
    app.pointerDown(ROOM_RECT.x + DEFAULT_DOLL_POS.x, ROOM_RECT.y + DEFAULT_DOLL_POS.y - 60)
  }

  it('새로고침해도 품에 남아 있고 내려놓을 수 있다', () => {
    const store = newStore()
    store.setRoom([teddy])
    holdTeddy(store)
    expect(store.room()).toHaveLength(0)

    const again = createStore()
    const app = createRoomApp(again, silentAudio)
    app.enter()
    tapHeld(app)
    expect(again.room().map((p) => p.kind)).toEqual(['teddy'])
    expect(createStore().held()).toBeNull()
  })

  it('가득 찬 방에는 내려놓지 않고, 먼저 놓은 가구를 지킨다', () => {
    const store = newStore()
    store.setRoom([teddy])
    const app = holdTeddy(store)
    store.setRoom([bed, ...lamps(MAX_ITEMS - 1)])
    tapHeld(app)
    expect(store.room()).toHaveLength(MAX_ITEMS)
    expect(store.room()[0]!.kind).toBe('bed')
    expect(store.held()).toBe('teddy')
  })
})
