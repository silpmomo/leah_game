/**
 * 3단계 — 광고 없는 오늘의 선물 & 행운 룰렛 규칙.
 *
 * 날짜 키(YYYY-MM-DD)를 기준으로 매일 1회 출석 선물과 3회 무료 룰렛을 제공한다.
 */

export const DAILY_SPINS = 3

export type GiftState = {
  lastClaimDate: string
  /** 1..7 출석 선물 단계 */
  streak: number
  spinDate: string
  spinsLeft: number
  /** 모은 보물 별 */
  stars: number
  /** 총 선물 수령 횟수 */
  claimedCount: number
  /** 돌리기 시작했지만 아직 안 준 룰렛 칸. 도중에 나가거나 꺼져도 다음에 준다 */
  pendingSpin?: string
}

export function todayKey(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function emptyGift(today = todayKey()): GiftState {
  return {
    lastClaimDate: '',
    streak: 0,
    spinDate: today,
    spinsLeft: DAILY_SPINS,
    stars: 0,
    claimedCount: 0,
  }
}

export function sanitizeGift(v: unknown): GiftState {
  const o = (v ?? {}) as Partial<GiftState>
  const today = todayKey()
  const spinDate = typeof o.spinDate === 'string' ? o.spinDate : today
  const rawSpins = Number(o.spinsLeft)
  const spinsLeft =
    spinDate === today
      ? Number.isFinite(rawSpins)
        ? Math.max(0, Math.min(DAILY_SPINS, Math.floor(rawSpins)))
        : DAILY_SPINS
      : DAILY_SPINS
  const streak = Number.isFinite(Number(o.streak)) ? Math.max(0, Math.min(7, Math.floor(Number(o.streak)))) : 0
  const stars = Number.isFinite(Number(o.stars)) && Number(o.stars) > 0 ? Math.floor(Number(o.stars)) : 0
  const claimedCount =
    Number.isFinite(Number(o.claimedCount)) && Number(o.claimedCount) > 0 ? Math.floor(Number(o.claimedCount)) : 0
  return {
    lastClaimDate: typeof o.lastClaimDate === 'string' ? o.lastClaimDate : '',
    streak,
    spinDate: today,
    spinsLeft,
    stars,
    claimedCount,
    ...(wheelSlotById(o.pendingSpin) ? { pendingSpin: o.pendingSpin } : {}),
  }
}

export type DailyGift = {
  day: number
  emoji: string
  name: string
  stars: number
  desc: string
}

export const DAILY_GIFTS: readonly DailyGift[] = [
  { day: 1, emoji: '🎀', name: '분홍 리본', stars: 2, desc: '반짝 별 2개 선물!' },
  { day: 2, emoji: '🧁', name: '딸기 컵케이크', stars: 3, desc: '달콤 별 3개 선물!' },
  { day: 3, emoji: '🎈', name: '하트 풍선', stars: 3, desc: '파티 별 3개 선물!' },
  { day: 4, emoji: '🧸', name: '포근 곰인형', stars: 4, desc: '포근 별 4개 선물!' },
  { day: 5, emoji: '💎', name: '보석 반지', stars: 5, desc: '보석 별 5개 선물!' },
  { day: 6, emoji: '🌈', name: '무지개 요술봉', stars: 6, desc: '무지개 별 6개 선물!' },
  { day: 7, emoji: '👑', name: '황금 공주 왕관', stars: 10, desc: '대박! 별 10개 선물!' },
]

export function canClaimDaily(s: GiftState, today: string): boolean {
  return s.lastClaimDate !== today
}

export function nextDailyGift(s: GiftState): DailyGift {
  const idx = s.streak % DAILY_GIFTS.length
  return DAILY_GIFTS[idx]!
}

export function claimDaily(s: GiftState, today: string): { state: GiftState; gift: DailyGift } {
  const gift = nextDailyGift(s)
  const nextStreak = s.streak >= DAILY_GIFTS.length ? 1 : s.streak + 1
  return {
    gift,
    state: {
      ...s,
      lastClaimDate: today,
      streak: nextStreak,
      stars: s.stars + gift.stars,
      claimedCount: s.claimedCount + 1,
    },
  }
}

export function refreshSpins(s: GiftState, today: string): GiftState {
  if (s.spinDate === today) return s
  return { ...s, spinDate: today, spinsLeft: DAILY_SPINS }
}

export function canSpin(s: GiftState, today: string): boolean {
  return refreshSpins(s, today).spinsLeft > 0
}

export function consumeSpin(s: GiftState, today: string): GiftState {
  const cur = refreshSpins(s, today)
  return { ...cur, spinsLeft: Math.max(0, cur.spinsLeft - 1) }
}

export type WheelRewardKind = 'outfit' | 'backdrop' | 'cake' | 'balloon' | 'puppy' | 'stars'

export type WheelSlot = {
  id: string
  emoji: string
  label: string
  color: string
  kind: WheelRewardKind
}

export const WHEEL_SLOTS: readonly WheelSlot[] = [
  { id: 'w-outfit', emoji: '👗', label: '깜짝 코디', color: '#ffb5d5', kind: 'outfit' },
  { id: 'w-stars', emoji: '⭐', label: '별 3개', color: '#ffe58f', kind: 'stars' },
  { id: 'w-cake', emoji: '🎂', label: '파티 케이크', color: '#ffd3b6', kind: 'cake' },
  { id: 'w-backdrop', emoji: '🌈', label: '배경 여행', color: '#c8b6ff', kind: 'backdrop' },
  { id: 'w-balloon', emoji: '🎈', label: '무지개 풍선', color: '#a8e6cf', kind: 'balloon' },
  { id: 'w-puppy', emoji: '🐶', label: '강아지 친구', color: '#b5e2fa', kind: 'puppy' },
]

export function wheelSlotById(id: unknown): WheelSlot | undefined {
  return WHEEL_SLOTS.find((s) => s.id === id)
}

/**
 * index 칸이 12시에 오는 각도. from 에서 적어도 세 바퀴를 더 돈다.
 * frac(0..1)은 칸 안에서 멈출 자리 — 늘 한가운데면 짜 맞춘 듯 보인다.
 */
export function wheelAngleFor(index: number, from: number, frac: number): number {
  const turn = Math.PI * 2
  const target = -((index + frac) * turn) / WHEEL_SLOTS.length
  const min = from + turn * 3
  return target + Math.ceil((min - target) / turn) * turn
}

/** 12시 포인터가 가리키는 슬롯 인덱스 계산 (angle 은 라디안, 시계방향 회전) */
export function wheelIndexAtAngle(angle: number): number {
  const n = WHEEL_SLOTS.length
  const seg = (Math.PI * 2) / n
  // 0번 슬롯의 시작을 -PI/2 (12시) 로 두고, 시계방향으로 회전한 angle 을 역산
  const norm = (((-angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2))
  return Math.floor(norm / seg) % n
}
