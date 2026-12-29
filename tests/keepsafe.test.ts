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
const { createGiftApp } = await import('../src/apps/giftApp')
const { sanitizeOutfit } = await import('../src/closet/state')
const { composeDoll } = await import('../src/doll/outfit')
const { itemById, itemsOf } = await import('../src/doll/wardrobe')
const { SLOTS } = await import('../src/doll/custom')
const { STAGE, slotPoint } = await import('../src/ui/crownScreen')
const { SPIN_RECT, WEAR_RECT } = await import('../src/ui/giftScreen')
const { ROOM_RECT } = await import('../src/ui/roomScreen')
const { BACK_RECT } = await import('../src/render/ui')
const { WHEEL_SLOTS, wheelAngleFor, wheelIndexAtAngle } = await import('../src/gift/rules')
const { DEFAULT_DOLL_POS, MAX_ITEMS } = await import('../src/room/rules')

type Store = ReturnType<typeof createStore>
type Kind = (typeof WHEEL_SLOTS)[number]['kind']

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

const center = (r: { x: number; y: number; w: number; h: number }): [number, number] => [
  r.x + r.w / 2,
  r.y + r.h / 2,
]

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

describe('행운 룰렛', () => {
  /** 원하는 칸이 나올 때까지 씨앗을 바꿔 가며 돌리기 시작한다 (작은 씨앗은 첫 값이 몰린다) */
  function spinFor(kind: Kind, prepare: (s: Store) => void = () => {}) {
    for (let seed = 1; seed < 300; seed++) {
      const store = newStore()
      prepare(store)
      const app = createGiftApp(store, silentAudio, seed * 7919 * 104729)
      app.enter()
      app.pointerDown(...center(SPIN_RECT))
      const slot = WHEEL_SLOTS.find((s) => s.id === store.gift().pendingSpin)
      if (slot?.kind === kind) return { store, app }
    }
    throw new Error(`${kind} 칸이 나오지 않았다`)
  }
  const finish = (app: ReturnType<typeof createGiftApp>): void => {
    for (let i = 0; i < 60 * 10 && app.screen() === 'spinning'; i++) app.update(1 / 60)
    expect(app.screen()).toBe('gift')
  }

  it('정한 칸 위에 바늘이 멈추는 각도를 만든다', () => {
    for (let i = 0; i < WHEEL_SLOTS.length; i++) {
      for (const from of [0, 1.3, 40]) {
        for (const f of [0.15, 0.5, 0.85]) {
          const to = wheelAngleFor(i, from, f)
          expect(wheelIndexAtAngle(to)).toBe(i)
          expect(to - from).toBeGreaterThan(Math.PI * 2 * 3)
        }
      }
    }
  })

  it('끝까지 돌면 선물을 한 번만 준다', () => {
    const { store, app } = spinFor('stars')
    finish(app)
    expect(store.gift().stars).toBe(3)
    app.enter()
    expect(store.gift().stars).toBe(3)
    expect(store.gift().spinsLeft).toBe(2)
  })

  it('도는 중에 뒤로 나가도 선물을 준다', () => {
    const { store, app } = spinFor('stars')
    expect(app.pointerDown(...center(BACK_RECT))).toBe('hub')
    expect(store.gift().stars).toBe(3)
  })

  it('도는 중에 Escape 로 나가도 선물을 준다', () => {
    const { store, app } = spinFor('stars')
    expect(app.escape()).toBe('hub')
    expect(store.gift().stars).toBe(3)
  })

  it('도는 중에 새로고침해도 다시 들어오면 선물을 준다', () => {
    spinFor('stars')
    const again = createStore()
    createGiftApp(again, silentAudio, 1).enter()
    expect(again.gift().stars).toBe(3)
    expect(createStore().gift().pendingSpin).toBeUndefined()
  })

  it('깜짝 코디는 입어 보기를 눌러야 갈아입는다', () => {
    const mine = { dress: itemsOf('dress')[0]!.id }
    const { store, app } = spinFor('outfit', (s) => s.setOutfit(mine))
    finish(app)
    expect(store.outfit()).toEqual(mine)
    app.pointerDown(...center(WEAR_RECT))
    expect(store.outfit()).not.toEqual(mine)
    expect(store.outfit().hair).toBeDefined()

    // 한 번 입으면 단추는 사라진다
    store.setOutfit(mine)
    app.pointerDown(...center(WEAR_RECT))
    expect(store.outfit()).toEqual(mine)
  })

  it('방이 가득 차면 가구 대신 별을 준다', () => {
    const full = [bed, ...lamps(MAX_ITEMS - 1)]
    const { store, app } = spinFor('cake', (s) => s.setRoom(full))
    finish(app)
    expect(store.room()).toEqual(full)
    expect(store.gift().stars).toBe(3)
  })

  it('방에 자리가 있으면 가구를 놓는다', () => {
    const { store, app } = spinFor('cake')
    finish(app)
    expect(store.room().map((p) => p.kind)).toEqual(['cake'])
  })
})

describe('인어 꼬리', () => {
  const mermaids = itemsOf('dress').filter((d) => d.id.startsWith('mermaid-'))
  const shoeNames = new Set(itemsOf('shoes').flatMap((s) => s.front.map((f) => f.img!.name)))
  const hasShoes = (o: Parameters<typeof composeDoll>[0]): boolean =>
    composeDoll(o).some((s) => s.img && shoeNames.has(s.img.name))
  const bodyOf = (o: Parameters<typeof composeDoll>[0]) =>
    composeDoll(o).find((s) => s.img?.name === 'd6-body')!

  it('다리는 꼬리 뒤에서 잘라 내고 손은 남긴다', () => {
    expect(mermaids).toHaveLength(5)
    for (const m of mermaids) {
      const clip = bodyOf({ dress: m.id }).clip!
      // 손끝 y≈250, 꼬리가 다리보다 좁아지는 곳 y≈350
      expect(clip.y + clip.h).toBeGreaterThan(250)
      expect(clip.y + clip.h).toBeLessThan(350)
    }
    expect(bodyOf({ dress: 'dress-mint' }).clip).toBeUndefined()
    expect(bodyOf({}).clip).toBeUndefined()
  })

  it('어떤 구두도 꼬리 밖으로 나오지 않고, 갈아입으면 다시 보인다', () => {
    for (const s of itemsOf('shoes')) {
      for (const m of mermaids) expect(hasShoes({ dress: m.id, shoes: s.id })).toBe(false)
      expect(hasShoes({ dress: 'dress-mint', shoes: s.id })).toBe(true)
    }
  })
})
