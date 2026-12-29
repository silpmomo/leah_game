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
const { SLOTS } = await import('../src/doll/custom')
const { STAGE, slotPoint } = await import('../src/ui/crownScreen')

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
