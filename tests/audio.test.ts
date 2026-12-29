import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOP_PAD_S, SFX_NAMES, TRACKS, createAudio } from '../src/core/audio'

const DIR = 'public/audio'

describe('음원 파일', () => {
  it('효과음과 배경음이 모두 있다', () => {
    const need = [...SFX_NAMES.map((n) => `sfx_${n}`), ...Object.keys(TRACKS).map((n) => `bgm_${n}`)]
    for (const f of need) expect(existsSync(join(DIR, `${f}.mp3`)), f).toBe(true)
  })

  it('놀이가 부르는 효과음은 전부 목록에 있다', () => {
    const called = new Set<string>()
    for (const f of [...readdirSync('src/apps').map((n) => `src/apps/${n}`), 'src/main.ts']) {
      const text = readFileSync(f, 'utf8')
      for (const line of text.split('\n').filter((l) => /audio\.play\(|sfx: '/.test(l))) {
        const from = line.search(/audio\.play\(|sfx: '/)
        for (const m of line.slice(from).matchAll(/(?:play\(|sfx: |\? |: )'([a-z]+)'/g)) called.add(m[1]!)
      }
    }
    expect(called.size).toBeGreaterThan(10)
    expect([...called].filter((n) => !(SFX_NAMES as readonly string[]).includes(n))).toEqual([])
  })
})

describe('배경음', () => {
  const started: { loopStart: number; loopEnd: number; stop: ReturnType<typeof vi.fn> }[] = []
  let release: () => void = () => undefined

  beforeEach(() => {
    started.length = 0
    const param = () => ({
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      cancelScheduledValues: vi.fn(),
    })
    class FakeCtx {
      state = 'running'
      currentTime = 0
      sampleRate = 48000
      destination = {}
      resume = async () => undefined
      createGain = () => ({ gain: param(), connect: vi.fn() })
      createDynamicsCompressor = () => ({
        threshold: param(), ratio: param(), attack: param(), release: param(), connect: vi.fn(),
      })
      createBufferSource = () => {
        const s = { loop: false, loopStart: 0, loopEnd: 0, connect: vi.fn(), stop: vi.fn(), start: () => { if (s.loop) started.push(s) } }
        return s
      }
      decodeAudioData = async () => ({ sampleRate: 48000, getChannelData: () => new Float32Array(8) })
    }
    vi.stubGlobal('window', { AudioContext: FakeCtx })
    const gate = new Promise<void>((r) => { release = r })
    vi.stubGlobal('fetch', async () => {
      await gate
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  const settle = () => new Promise((r) => setTimeout(r, 5))

  it('곡 길이만큼만 돈다', async () => {
    const a = createAudio()
    a.startBgm('show')
    release()
    await settle()
    expect(started).toHaveLength(1)
    expect(started[0]!.loopStart).toBe(LOOP_PAD_S)
    expect(started[0]!.loopEnd - started[0]!.loopStart).toBeCloseTo(TRACKS.show.loopS)
  })

  it('받는 사이에 화면을 나가면 틀지 않는다', async () => {
    const a = createAudio()
    a.startBgm('closet')
    a.stopBgm()
    release()
    await settle()
    expect(started).toHaveLength(0)
  })

  it('나갔다 바로 돌아와도 한 곡만 튼다', async () => {
    const a = createAudio()
    a.startBgm('closet')
    a.stopBgm()
    a.startBgm('closet')
    release()
    await settle()
    expect(started).toHaveLength(1)
  })

  it('곡을 바꾸면 앞 곡을 멈춘다', async () => {
    const a = createAudio()
    release()
    a.startBgm('closet')
    await settle()
    a.startBgm('show')
    await settle()
    expect(started).toHaveLength(2)
    expect(started[0]!.stop).toHaveBeenCalledOnce()
    expect(started[1]!.stop).not.toHaveBeenCalled()
  })
})
