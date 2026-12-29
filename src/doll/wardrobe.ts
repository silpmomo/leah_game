/**
 * 옷장 — 6등신 공주 인형 아이템 표.
 *
 * 아이템 아이디는 저장 데이터에 그대로 남는다. 아이템을 없앨 때는 LEGACY_IDS 에
 * 대신 입힐 아이템을 적는다. 안 적으면 저장된 코디에서 그 칸이 빈다.
 */
import type { Rect } from '../engine/view'
import type { Shape } from '../engine/shapes'
import { art, artBounds, type ArtName } from './art'
import { hairLayers, type HairStyle } from './body'
import { XF, xfRect } from './fit'
import type { Category, ColorTag, Item, ThemeTag } from './kinds'

/** 벡터 소품의 썸네일 영역 */
export const THUMB_VIEW = {
  crown: xfRect(XF.crown, { x: 72, y: 12, w: 56, h: 42 }),
  wings: xfRect(XF.wings, { x: 0, y: 40, w: 200, h: 240 }),
  wand: xfRect(XF.wand, { x: 108, y: 166, w: 56, h: 86 }),
} as const satisfies Partial<Record<Category, Rect>>

type Row = {
  id: string
  name: string
  color: ColorTag
  theme?: ThemeTag
}

/** 조각 이름, 또는 [조각 이름, 입힐 색] */
type Layer = ArtName | readonly [ArtName, string]

function layer(l: Layer): Shape {
  return typeof l === 'string' ? art(l) : art(l[0], l[1])
}

function nameOf(l: Layer): ArtName {
  return typeof l === 'string' ? l : l[0]
}

/** 일러스트 아이템. front 는 몸 앞, back 은 몸 뒤 */
function pic(cat: Category, row: Row, front: readonly Layer[], back: readonly Layer[] = []): Item {
  const all = [...back, ...front].map(nameOf)
  return {
    ...row,
    cat,
    front: front.map(layer),
    ...(back.length ? { back: back.map(layer) } : {}),
    thumb: artBounds(all),
  }
}

function hair(row: Row, h: HairStyle): Item {
  const { back, front } = hairLayers(h)
  const names = [`d6-hair${h.style}`, `d6-hair${h.style}-back`] as ArtName[]
  return { ...row, cat: 'hair', back, front, hair: h, thumb: artBounds(names, 4) }
}

const dress = (row: Row & { tail?: boolean }, front: readonly Layer[]): Item => pic('dress', row, front)
const shoes = (row: Row, front: readonly Layer[]): Item => pic('shoes', row, front)
const necklace = (row: Row, front: readonly Layer[]): Item => pic('necklace', row, front)
const gloves = (row: Row, front: readonly Layer[]): Item => pic('gloves', row, front)
const earrings = (row: Row, front: readonly Layer[]): Item => pic('earrings', row, front)

// ── 드레스 20 ──────────────────────────────────────────────────

const DRESSES: Item[] = [
  dress({ id: 'dress-mint', name: '민트 꽃 드레스', color: 'teal', theme: 'flower' }, ['d6-dress-mint']),
  dress({ id: 'dress-pink-frill', name: '분홍 프릴 드레스', color: 'pink', theme: 'rose' }, ['d6-dress-pink']),
  dress({ id: 'dress-red-royal', name: '빨강 궁전 드레스', color: 'red', theme: 'royal' }, ['d6-dress-red']),
  dress({ id: 'dress-white-goddess', name: '하얀 여신 드레스', color: 'white', theme: 'snow' }, ['d6-dress-white']),
  dress({ id: 'dress-gold-ball', name: '황금 드레스', color: 'gold', theme: 'royal' }, [['d6-dress-pink', '#e8b93a']]),
  dress({ id: 'dress-sky-frill', name: '하늘 프릴 드레스', color: 'blue', theme: 'snow' }, [['d6-dress-pink', '#7fb6f2']]),
  dress({ id: 'dress-lilac-frill', name: '라일락 프릴 드레스', color: 'purple', theme: 'fairy' }, [['d6-dress-pink', '#b48ae0']]),
  dress({ id: 'dress-berry', name: '딸기 드레스', color: 'pink', theme: 'flower' }, [['d6-dress-mint', '#f48fb1']]),
  dress({ id: 'dress-galaxy', name: '별하늘 드레스', color: 'purple', theme: 'star' }, ['d6-dress-galaxy']),
  dress({ id: 'dress-night-blue', name: '파란 밤 드레스', color: 'blue', theme: 'night' }, [['d6-dress-galaxy', '#3b6db3']]),
  dress({ id: 'dress-snowflake', name: '눈꽃 드레스', color: 'white', theme: 'snow' }, ['d6-dress-snow']),
  dress({ id: 'dress-forest-fairy', name: '숲속 요정 옷', color: 'green', theme: 'forest' }, ['d6-dress-forest']),
  dress({ id: 'dress-bunny-apron', name: '하늘 꽃 드레스', color: 'blue', theme: 'flower' }, [['d6-dress-mint', '#7fb6f2']]),
  dress({ id: 'dress-desert', name: '사막 여행 옷', color: 'brown', theme: 'desert' }, ['d6-dress-desert']),
  dress({ id: 'dress-white-tee', name: '하얀 원피스', color: 'white' }, [['d6-dress-mint', '#f2edf7']]),
  dress({ id: 'mermaid-teal', name: '청록 인어 꼬리', color: 'teal', theme: 'sea', tail: true }, ['d6-dress-mermaid']),
  dress({ id: 'mermaid-pink', name: '분홍 인어 꼬리', color: 'pink', theme: 'sea', tail: true }, [['d6-dress-mermaid', '#f48fb1']]),
  dress({ id: 'mermaid-purple', name: '보라 인어 꼬리', color: 'purple', theme: 'sea', tail: true }, [['d6-dress-mermaid', '#b48ae0']]),
  dress({ id: 'mermaid-blue', name: '파랑 인어 꼬리', color: 'blue', theme: 'sea', tail: true }, [['d6-dress-mermaid', '#6aa9e0']]),
  dress({ id: 'mermaid-gold', name: '황금 인어 꼬리', color: 'gold', theme: 'sea', tail: true }, [['d6-dress-mermaid', '#e8b93a']]),
]

// ── 머리 9 ─────────────────────────────────────────────────────

const HAIRS: Item[] = [
  hair({ id: 'hair-long', name: '긴 생머리', color: 'brown' }, { style: 2 }),
  hair({ id: 'hair-wave', name: '웨이브 머리', color: 'brown', theme: 'flower' }, { style: 1 }),
  hair({ id: 'hair-pony', name: '높은 포니테일', color: 'brown' }, { style: 3 }),
  hair({ id: 'hair-updo', name: '올림머리', color: 'brown', theme: 'royal' }, { style: 4 }),
  hair({ id: 'hair-bob', name: '찰랑 단발', color: 'brown' }, { style: 5 }),
  pic('hair', { id: 'hair-rainbow-lilac', name: '무지개 보라 머리', color: 'purple', theme: 'star' }, [['d6-hair1', '#b48ae0']], [['d6-hair1-back', '#b48ae0']]),
  pic('hair', { id: 'hair-rainbow-pink', name: '무지개 분홍 머리', color: 'pink', theme: 'star' }, [['d6-hair1', '#f48fb1']], [['d6-hair1-back', '#f48fb1']]),
  pic('hair', { id: 'hair-rainbow-green', name: '무지개 초록 머리', color: 'green', theme: 'fairy' }, [['d6-hair2', '#70c49a']], [['d6-hair2-back', '#70c49a']]),
  pic('hair', { id: 'hair-rainbow-blue', name: '무지개 파랑 머리', color: 'blue', theme: 'fairy' }, [['d6-hair3', '#7fb6f2']], [['d6-hair3-back', '#7fb6f2']]),
]

// ── 왕관·머리 장식 7 ───────────────────────────────────────────

const CROWNS: Item[] = [
  pic('crown', { id: 'crown-tiara-silver', name: '은빛 티아라', color: 'silver', theme: 'royal' }, ['gen-crown-tiara-silver']),
  pic('crown', { id: 'crown-gold-royal', name: '황금 왕관', color: 'gold', theme: 'royal' }, ['gen-crown-gold-royal']),
  pic('crown', { id: 'crown-flower-pink', name: '분홍 꽃 화관', color: 'pink', theme: 'flower' }, ['gen-crown-flower-pink']),
  pic('crown', { id: 'crown-pearl-white', name: '진주 머리띠', color: 'white', theme: 'royal' }, ['gen-crown-pearl-white']),
  pic('crown', { id: 'crown-snow-ice', name: '눈꽃 티아라', color: 'blue', theme: 'snow' }, ['gen-crown-snow-ice']),
  pic('crown', { id: 'crown-star-gold', name: '별 왕관', color: 'gold', theme: 'star' }, ['gen-crown-star-gold']),
  pic('crown', { id: 'crown-heart-tiara', name: '하트 보석 티아라', color: 'gold', theme: 'royal' }, ['gen-tiara-heart']),
]

// ── 구두 12 ────────────────────────────────────────────────────

const SHOES: Item[] = [
  shoes({ id: 'shoes-glass', name: '유리 구두', color: 'blue', theme: 'royal' }, ['d6-shoes-glass']),
  shoes({ id: 'shoes-cream', name: '크림 리본 구두', color: 'white', theme: 'flower' }, ['d6-shoes-cream']),
  shoes({ id: 'shoes-party-pink', name: '분홍 구두', color: 'pink', theme: 'rose' }, ['d6-shoes-pink']),
  shoes({ id: 'shoes-violet', name: '보라 구두', color: 'purple', theme: 'fairy' }, [['d6-shoes-pink', '#b48ae0']]),
  shoes({ id: 'shoes-fairy', name: '꽃 샌들', color: 'green', theme: 'forest' }, ['d6-shoes-fairy']),
  shoes({ id: 'shoes-party-blue', name: '파랑 구두', color: 'blue' }, [['d6-shoes-pink', '#7fb6f2']]),
  shoes({ id: 'shoes-party-red', name: '빨강 구두', color: 'red', theme: 'royal' }, ['d6-shoes-red']),
  shoes({ id: 'shoes-silver', name: '은빛 구두', color: 'silver', theme: 'snow' }, ['d6-shoes-silver']),
  shoes({ id: 'shoes-boots', name: '갈색 부츠', color: 'brown', theme: 'desert' }, ['d6-shoes-boots']),
  shoes({ id: 'shoes-gold', name: '황금 샌들', color: 'gold', theme: 'royal' }, ['d6-shoes-gold']),
  shoes({ id: 'shoes-green', name: '숲 구두', color: 'green', theme: 'forest' }, [['d6-shoes-cream', '#6ec492']]),
  shoes({ id: 'shoes-flip', name: '바닷가 샌들', color: 'teal', theme: 'sea' }, [['d6-shoes-gold', '#64c7c7']]),
]

// ── 목걸이 6 ───────────────────────────────────────────────────

const NECKLACES: Item[] = [
  necklace({ id: 'neck-pearl', name: '진주 목걸이', color: 'white', theme: 'royal' }, ['d6-necklace']),
  necklace({ id: 'neck-moon', name: '달 목걸이', color: 'silver', theme: 'star' }, [['d6-necklace', '#b8c8e8']]),
  necklace({ id: 'neck-lace', name: '눈꽃 목걸이', color: 'blue', theme: 'snow' }, [['d6-necklace', '#7fb6f2']]),
  necklace({ id: 'neck-shell', name: '바다 목걸이', color: 'teal', theme: 'sea' }, [['d6-necklace', '#64c7c7']]),
  necklace({ id: 'neck-party-3', name: '장미 목걸이', color: 'red', theme: 'rose' }, [['d6-necklace', '#e05a7a']]),
  necklace({ id: 'neck-party-4', name: '황금 목걸이', color: 'gold', theme: 'desert' }, [['d6-necklace', '#f0c04a']]),
]

// ── 장갑 5 ─────────────────────────────────────────────────────

const GLOVES: Item[] = [
  gloves({ id: 'gloves-long', name: '긴 장갑', color: 'white', theme: 'royal' }, ['d6-gloves']),
  gloves({ id: 'gloves-white', name: '눈꽃 장갑', color: 'blue', theme: 'snow' }, [['d6-gloves', '#a8d4ff']]),
  gloves({ id: 'gloves-pink', name: '분홍 장갑', color: 'pink', theme: 'rose' }, [['d6-gloves', '#f8b4cf']]),
  gloves({ id: 'gloves-gold', name: '황금 장갑', color: 'gold', theme: 'royal' }, [['d6-gloves', '#f4d06f']]),
  gloves({ id: 'gloves-flower', name: '보라 장갑', color: 'purple', theme: 'fairy' }, [['d6-gloves', '#c4a4e8']]),
]

// ── 망토 5 ─────────────────────────────────────────────────────

function cape(row: Row, tint?: string): Item {
  const c = (n: ArtName): Layer => (tint ? [n, tint] : n)
  return pic('cape', row, [c('d6-cape-front')], [c('d6-cape')])
}

const CAPES: Item[] = [
  cape({ id: 'cape-rose', name: '장미 망토', color: 'pink', theme: 'rose' }),
  cape({ id: 'cape-forest', name: '숲속 망토', color: 'green', theme: 'forest' }, '#68b888'),
  cape({ id: 'cape-snow', name: '눈나라 망토', color: 'blue', theme: 'snow' }, '#7fb6f2'),
  cape({ id: 'cape-gold', name: '황금 망토', color: 'gold', theme: 'royal' }, '#f0c04a'),
  cape({ id: 'cape-star', name: '빨강 망토', color: 'red', theme: 'royal' }, '#d84a5a'),
]

// ── 날개 5 ─────────────────────────────────────────────────────

const WINGS: Item[] = [
  pic('wings', { id: 'wing-fairy-pink', name: '요정 날개', color: 'pink', theme: 'fairy' }, [], ['gen-wing-fairy-pink']),
  pic('wings', { id: 'wing-butterfly-blue', name: '나비 날개', color: 'blue', theme: 'fairy' }, [], ['gen-wing-butterfly-blue']),
  pic('wings', { id: 'wing-angel-white', name: '천사 날개', color: 'white', theme: 'fairy' }, [], ['gen-wing-angel-white']),
  pic('wings', { id: 'wing-sparkle-gold', name: '반짝 날개', color: 'gold', theme: 'star' }, [], ['gen-wing-sparkle-gold']),
  pic('wings', { id: 'wing-pink-fairy', name: '분홍 나비 날개', color: 'pink', theme: 'fairy' }, [], ['gen-wings-pink']),
]

// ── 귀걸이 6 ───────────────────────────────────────────────────

const EARRINGS: Item[] = [
  earrings({ id: 'ear-star-gold', name: '별 귀걸이', color: 'gold', theme: 'star' }, ['d6-earrings']),
  earrings({ id: 'ear-star-silver', name: '은별 귀걸이', color: 'silver', theme: 'snow' }, [['d6-earrings', '#c4d4ec']]),
  earrings({ id: 'ear-flower', name: '보라 별 귀걸이', color: 'purple', theme: 'fairy' }, [['d6-earrings', '#b48ae0']]),
  earrings({ id: 'ear-party-3', name: '분홍 별 귀걸이', color: 'pink', theme: 'rose' }, [['d6-earrings', '#f48fb1']]),
  earrings({ id: 'ear-party-2', name: '빨강 별 귀걸이', color: 'red', theme: 'royal' }, [['d6-earrings', '#e05a6a']]),
  earrings({ id: 'ear-ring-gold', name: '바다 별 귀걸이', color: 'blue', theme: 'sea' }, [['d6-earrings', '#6aa9e0']]),
]

// ── 소품 6 ─────────────────────────────────────────────────────

const WANDS: Item[] = [
  pic('wand', { id: 'wand-star', name: '별 지팡이', color: 'gold', theme: 'star' }, ['gen-wand-star']),
  pic('wand', { id: 'wand-crystal', name: '마법 수정봉', color: 'purple', theme: 'fairy' }, ['gen-wand-crystal']),
  pic('wand', { id: 'wand-bouquet', name: '꽃다발', color: 'pink', theme: 'flower' }, ['gen-wand-bouquet']),
  pic('wand', { id: 'wand-fan', name: '레이스 부채', color: 'pink', theme: 'royal' }, ['gen-wand-fan']),
  pic('wand', { id: 'wand-bag', name: '작은 손가방', color: 'purple', theme: 'royal' }, ['gen-wand-bag']),
  pic('wand', { id: 'wand-heart', name: '하트 별 요술봉', color: 'pink', theme: 'star' }, ['gen-wand-heart']),
]

export const ITEMS: readonly Item[] = [
  ...DRESSES,
  ...HAIRS,
  ...CROWNS,
  ...SHOES,
  ...NECKLACES,
  ...GLOVES,
  ...CAPES,
  ...WINGS,
  ...EARRINGS,
  ...WANDS,
]

const BY_ID = new Map<string, Item>(ITEMS.map((i) => [i.id, i]))

export function itemById(id: string | undefined): Item | undefined {
  return id ? BY_ID.get(id) : undefined
}

/** 6등신으로 바꾸며 없어진 아이템 → 색·테마가 가장 가까운 지금 아이템 */
const LEGACY_IDS = new Map<string, string>([
  ['hair-short', 'hair-bob'],
  ['hair-side', 'hair-pony'],
  ['hair-mini-bun', 'hair-updo'],
  ['hair-side-long', 'hair-long'],
  ['hair-big-bun', 'hair-updo'],
  ['hair-long-wave', 'hair-wave'],
  ['hair-curly-bob', 'hair-bob'],
  ['crown-violet-flowers', 'crown-flower-pink'],
  ['crown-gold-flowers', 'crown-flower-pink'],
  ['crown-hibiscus', 'crown-flower-pink'],
  ['crown-red-band', 'crown-pearl-white'],
  ['crown-bunny-ears', 'crown-pearl-white'],
  ['crown-antlers', 'crown-flower-pink'],
  ['hat-party-1', 'crown-star-gold'],
  ['hat-party-2', 'crown-star-gold'],
  ['shoes-party-green', 'shoes-green'],
  ['shoes-party-yellow', 'shoes-gold'],
  ['shoes-pink-socks', 'shoes-party-pink'],
  ['shoes-black', 'shoes-silver'],
  ['neck-party-1', 'neck-moon'],
  ['neck-party-2', 'neck-shell'],
  ['bracelet-1', 'gloves-pink'],
  ['bracelet-2', 'gloves-gold'],
  ['bracelet-3', 'gloves-white'],
  ['bracelet-4', 'gloves-gold'],
  ['wing-glass', 'wing-angel-white'],
  ['ear-ring-silver', 'ear-star-silver'],
  ['ear-party-1', 'ear-flower'],
  ['ear-party-4', 'ear-star-gold'],
  ['pet-bunny', 'wand-bouquet'],
  ['surfboard', 'wand-crystal'],
])

/** 저장값의 아이디를 지금 쓰는 아이디로 */
export function currentId(id: string): string {
  return LEGACY_IDS.get(id) ?? id
}

export function itemsOf(cat: Category): Item[] {
  return ITEMS.filter((i) => i.cat === cat)
}
