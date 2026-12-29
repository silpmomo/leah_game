/**
 * 소리 — 미리 만든 스테레오 음원(public/audio)을 WebAudio 로 튼다.
 *
 * 음원을 못 받거나 오디오를 못 쓰는 환경에서도 놀이는 그대로 된다. 그 소리만
 * 나지 않는다. 음원을 다시 만드는 법은 tools/audio/README.md 에 있다.
 */
export const SFX_NAMES = [
  'tap', // 버튼 — 짧고 부드럽게. 아이가 수십 번 누른다
  'wear', // 옷 입기
  'remove', // 옷 벗기
  'sparkle', // 반짝임 — 마법가루
  'gem', // 보석 붙이기
  'camera', // 사진 찍기
  'star', // 별 하나 획득
  'cheer', // 완성 팡파레
  'sticker', // 스티커 획득
  'place', // 가구 놓기
  'poof', // 치우기
  'page', // 화면 넘기기
  'magic', // 마법 지팡이
] as const

/**
 * 한 바퀴 길이(초) = 마디 수 × 4박 × 60 / BPM.
 *
 * mp3 는 앞뒤에 인코더 지연이 붙어 파일째로 반복하면 이음새가 끊긴다. 그래서
 * 파일 앞뒤에 LOOP_PAD_S 만큼 이어지는 소리를 덧붙여 두고 가운데만 돈다.
 * 지연이 얼마든 돌아가는 구간의 길이가 같으니 끊기지 않는다.
 */
export const TRACKS = {
  /** 옷장 — 첼레스타·하프·플루트. 느리고 포근하다 */
  closet: { loopS: (32 * 4 * 60) / 104 },
  /** 패션쇼 — 피아노·현악·브라스·드럼. 경쾌하다 */
  show: { loopS: (40 * 4 * 60) / 138 },
} as const

export type TrackName = keyof typeof TRACKS

export const LOOP_PAD_S = 0.2

const MASTER_GAIN = 0.8
const BGM_GAIN = 0.5
const FADE_IN_S = 0.4
const FADE_OUT_S = 0.25
/** 이보다 늦게 준비된 효과음은 버린다. 뒤늦게 울리면 누른 것과 어긋난다 */
const SFX_LATE_MS = 250

export const audioUrl = (file: string): string => `${import.meta.env.BASE_URL}audio/${file}.mp3`

export type Audio = {
  play: (name: string) => void
  setMuted: (v: boolean) => void
  muted: () => boolean
  /** 사용자 제스처 안에서 불러야 한다 */
  unlock: () => void
  resume: () => Promise<void>
  startBgm: (track?: TrackName) => void
  stopBgm: () => void
  state: () => string
}

type AudioCtor = new () => AudioContext
type Sfx = { buffer: AudioBuffer; from: number }

/** 인코더가 앞에 붙인 무음을 건너뛸 자리(초) */
function soundStart(buffer: AudioBuffer): number {
  const data = buffer.getChannelData(0)
  const i = data.findIndex((v) => Math.abs(v) > 0.003)
  return i > 0 ? i / buffer.sampleRate : 0
}

export function createAudio(): Audio {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let isMuted = false

  /** 받아 둔 파일. 실패한 것은 지워서 다음에 다시 받는다 */
  const files = new Map<string, Promise<ArrayBuffer>>()
  const buffers = new Map<string, Promise<AudioBuffer>>()
  const sfx = new Map<string, Sfx>()

  let wanted: TrackName | null = null
  let playing: { src: AudioBufferSourceNode; gain: GainNode } | null = null

  function download(file: string): Promise<ArrayBuffer> {
    const had = files.get(file)
    if (had) return had
    const p = fetch(audioUrl(file)).then((r) => {
      if (!r.ok) throw new Error(`${file}: ${r.status}`)
      return r.arrayBuffer()
    })
    files.set(file, p)
    p.catch(() => files.delete(file))
    return p
  }

  function decode(c: AudioContext, file: string): Promise<AudioBuffer> {
    const had = buffers.get(file)
    if (had) return had
    const p = download(file).then((raw) => c.decodeAudioData(raw))
    buffers.set(file, p)
    // 디코딩하면 raw 가 비워지므로 성공하든 실패하든 들고 있지 않는다
    p.then(
      () => files.delete(file),
      () => {
        files.delete(file)
        buffers.delete(file)
      },
    )
    return p
  }

  async function loadSfx(c: AudioContext, name: string): Promise<Sfx> {
    const buffer = await decode(c, `sfx_${name}`)
    const ready = sfx.get(name) ?? { buffer, from: soundStart(buffer) }
    sfx.set(name, ready)
    return ready
  }

  function ensure(): AudioContext | null {
    if (ctx) return ctx
    const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor }
    const Ctor = w.AudioContext ?? w.webkitAudioContext
    if (!Ctor) return null // 오디오를 못 쓰는 환경에서도 놀이는 된다
    const c = new Ctor()
    ctx = c
    master = c.createGain()
    master.gain.value = isMuted ? 0 : MASTER_GAIN
    // 팡파레와 배경음이 겹쳐도 찌그러지지 않게 넘치는 만큼만 누른다
    const limiter = c.createDynamicsCompressor()
    limiter.threshold.value = -3
    limiter.ratio.value = 12
    limiter.attack.value = 0.003
    limiter.release.value = 0.15
    master.connect(limiter)
    limiter.connect(c.destination)
    for (const name of SFX_NAMES) loadSfx(c, name).catch(() => undefined)
    return c
  }

  function emit(c: AudioContext, s: Sfx): void {
    if (!master || isMuted) return
    const src = c.createBufferSource()
    src.buffer = s.buffer
    src.connect(master)
    src.start(0, s.from)
  }

  async function startWanted(c: AudioContext, track: TrackName): Promise<void> {
    const buffer = await decode(c, `bgm_${track}`)
    // 받는 사이에 화면을 나갔거나 다른 곡으로 바뀌었다
    if (wanted !== track || playing || !master) return
    const src = c.createBufferSource()
    const gain = c.createGain()
    src.buffer = buffer
    src.loop = true
    src.loopStart = LOOP_PAD_S
    src.loopEnd = LOOP_PAD_S + TRACKS[track].loopS
    gain.gain.setValueAtTime(0, c.currentTime)
    gain.gain.linearRampToValueAtTime(BGM_GAIN, c.currentTime + FADE_IN_S)
    src.connect(gain)
    gain.connect(master)
    src.start(0, LOOP_PAD_S)
    playing = { src, gain }
  }

  function stopBgm(): void {
    wanted = null
    if (!playing || !ctx) return
    const { src, gain } = playing
    playing = null
    const t = ctx.currentTime
    gain.gain.cancelScheduledValues(t)
    gain.gain.setValueAtTime(gain.gain.value, t)
    gain.gain.linearRampToValueAtTime(0, t + FADE_OUT_S)
    src.stop(t + FADE_OUT_S + 0.02)
  }

  // 첫 터치에서 바로 소리가 나도록 효과음 파일은 미리 받아 둔다
  for (const name of SFX_NAMES) download(`sfx_${name}`).catch(() => undefined)

  return {
    play(name: string): void {
      if (isMuted) return
      const c = ensure()
      if (!c) return
      if (c.state !== 'running') void c.resume()
      const ready = sfx.get(name)
      if (ready) {
        emit(c, ready)
        return
      }
      const askedAt = performance.now()
      loadSfx(c, name)
        .then((s) => {
          if (performance.now() - askedAt < SFX_LATE_MS) emit(c, s)
        })
        .catch(() => undefined)
    },

    setMuted(v: boolean): void {
      isMuted = v
      if (master) master.gain.value = v ? 0 : MASTER_GAIN
    },

    muted(): boolean {
      return isMuted
    },

    /** iOS 는 제스처 안에서 컨텍스트를 만들고 소리를 한 번 내야 허용한다 */
    unlock(): void {
      const c = ensure()
      if (!c) return
      void c.resume()
      const src = c.createBufferSource()
      src.buffer = c.createBuffer(1, 1, c.sampleRate)
      src.connect(c.destination)
      src.start(0)
    },

    async resume(): Promise<void> {
      const c = ensure()
      if (c && c.state !== 'running') await c.resume()
    },

    startBgm(track: TrackName = 'closet'): void {
      if (wanted === track) return
      stopBgm()
      const c = ensure()
      if (!c) return
      wanted = track
      startWanted(c, track).catch(() => {
        // 못 받았으면 다음 화면에 들어갈 때 다시 해 본다
        if (wanted === track) wanted = null
      })
    },

    stopBgm,

    state(): string {
      return ctx ? ctx.state : 'none'
    },
  }
}
