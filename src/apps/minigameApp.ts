/**
 * 2단계 미니게임 앱 — 10스테이지 풍선 팡팡 & 5단계 성장 강아지 키우기.
 */
import type { Audio } from '../core/audio'
import { createRng } from '../engine/rng'
import { burst, stepParticles, type Particle } from '../engine/particles'
import { inRect } from '../engine/view'
import { drawParticles } from '../render/effects'
import { backHit } from '../render/ui'
import {
  BALLOON_STAGES,
  applyPetAction,
  balloonPoints,
  decayPet,
  hitBalloon,
  hydratePet,
  petStageSpec,
  pickNextWish,
  popBalloonAt,
  spawnBalloon,
  stageSpec,
  stageStars,
  stepBalloons,
  toPetSave,
  type Balloon,
  type PetState,
} from '../minigame/rules'
import {
  BALLOON_NEXT_RECT,
  BALLOON_RETRY_RECT,
  balloonStageHit,
  drawBalloonGame,
  drawBalloonStages,
  drawMinigameMenu,
  drawPetCareGame,
  menuHit,
  petHit,
} from '../ui/minigameScreen'
import type { Store } from './store'
import type { GameApp } from './types'

type Sub = 'menu' | 'balloon_stages' | 'balloon' | 'pet'

export function createMinigameApp(store: Store, audio: Audio, seed = Date.now()): GameApp {
  const rng = createRng(seed)
  let particles: Particle[] = []

  let sub: Sub = 'menu'

  // 풍선 팡팡 상태
  let currentStage = 1
  let balloons: Balloon[] = []
  let nextBalloonId = 1
  let spawnMs = 0
  let remainMs = 0
  let poppedCount = 0
  let score = 0
  let combo = 0
  let done = false
  let cleared = false
  let earnedStars = 0

  // 강아지 키우기 상태
  let pet: PetState = hydratePet(store.minigame().pet)
  let petToast: string | null = null
  let petToastMs = 0
  let petSaveAccumMs = 0

  function savePet(): void {
    const prev = store.minigame()
    store.setMinigame({ ...prev, petCares: pet.cares, pet: toPetSave(pet) })
  }

  function startBalloonStage(stageNum: number): void {
    const spec = stageSpec(stageNum)
    currentStage = spec.stage
    sub = 'balloon'
    balloons = []
    particles = []
    nextBalloonId = 1
    spawnMs = 0
    remainMs = spec.durationMs
    poppedCount = 0
    score = 0
    combo = 0
    done = false
    cleared = false
    earnedStars = 0
    for (let i = 0; i < 3; i++) {
      const b = spawnBalloon(nextBalloonId++, rng, spec.speedMul)
      b.y -= 60 + i * 70
      balloons.push(b)
    }
    audio.play('tap')
  }

  function finishBalloonStage(didClear: boolean): void {
    const spec = stageSpec(currentStage)
    // 잔류 풍선·이전 파티클을 즉시 비워 결과 화면 뒤에 남지 않게 한다
    balloons = []
    particles = []
    done = true
    cleared = didClear
    earnedStars = stageStars(didClear, remainMs, spec.durationMs)

    const prev = store.minigame()
    const nextStars = { ...prev.balloonStars }
    if (didClear && earnedStars > (nextStars[currentStage] ?? 0)) {
      nextStars[currentStage] = earnedStars
    }
    const nextUnlocked =
      didClear && currentStage < BALLOON_STAGES.length
        ? Math.max(prev.balloonUnlocked, currentStage + 1)
        : prev.balloonUnlocked

    store.setMinigame({
      ...prev,
      balloonBest: Math.max(prev.balloonBest, score),
      balloonUnlocked: nextUnlocked,
      balloonStars: nextStars,
    })

    if (didClear) {
      audio.play('cheer')
      particles = burst(rng, 180, 220, 26)
    } else {
      audio.play('remove')
    }
  }

  function startPet(): void {
    sub = 'pet'
    particles = []
    pet = hydratePet(store.minigame().pet)
    pet = { ...pet, wish: pickNextWish(pet, rng) }
    petToast = `${petStageSpec(pet.stage).title}가 반갑게 꼬리를 흔들어요!`
    petToastMs = 1500
    petSaveAccumMs = 0
    audio.play('tap')
  }

  return {
    screen: () => sub,

    enter(): void {
      sub = 'menu'
      balloons = []
      particles = []
    },

    update(dt: number): void {
      const dtMs = dt * 1000
      particles = stepParticles(particles, dt)

      if (sub === 'balloon' && !done) {
        const spec = stageSpec(currentStage)
        remainMs = Math.max(0, remainMs - dtMs)
        balloons = stepBalloons(balloons, dtMs)
        spawnMs -= dtMs
        if (spawnMs <= 0 && balloons.length < spec.maxOnScreen) {
          balloons.push(spawnBalloon(nextBalloonId++, rng, spec.speedMul))
          spawnMs = spec.spawnMs * (0.8 + rng.next() * 0.4)
        }
        if (remainMs <= 0) {
          finishBalloonStage(poppedCount >= spec.target)
        }
      }

      if (sub === 'pet') {
        pet = decayPet(pet, dtMs)
        petSaveAccumMs += dtMs
        if (petSaveAccumMs >= 5000) {
          petSaveAccumMs = 0
          savePet()
        }
        if (pet.moodMs > 0) {
          pet = { ...pet, moodMs: Math.max(0, pet.moodMs - dtMs) }
          if (pet.moodMs === 0) {
            pet = { ...pet, mood: 'idle' }
          }
        }
        if (petToastMs > 0) {
          petToastMs = Math.max(0, petToastMs - dtMs)
          if (petToastMs === 0) petToast = null
        }
      }
    },

    render(ctx, tick): void {
      if (sub === 'menu') {
        drawMinigameMenu(ctx, store.minigame(), audio.muted(), store.stickerCount())
      } else if (sub === 'balloon_stages') {
        drawBalloonStages(ctx, store.minigame(), audio.muted(), store.stickerCount())
      } else if (sub === 'balloon') {
        const spec = stageSpec(currentStage)
        drawBalloonGame(
          ctx,
          {
            spec,
            balloons,
            popped: poppedCount,
            score,
            combo,
            remainMs,
            done,
            cleared,
            stars: earnedStars,
            hasNext: currentStage < BALLOON_STAGES.length,
            muted: audio.muted(),
            stickers: store.stickerCount(),
          },
          tick,
        )
      } else {
        drawPetCareGame(
          ctx,
          {
            pet,
            toast: petToast,
            muted: audio.muted(),
            stickers: store.stickerCount(),
          },
          tick,
        )
      }
      drawParticles(ctx, particles)
    },

    pointerDown(px: number, py: number): 'hub' | null {
      if (backHit(px, py)) {
        audio.play('tap')
        if (sub === 'menu') return 'hub'
        if (sub === 'balloon') {
          balloons = []
          particles = []
          sub = 'balloon_stages'
          return null
        }
        if (sub === 'pet') savePet()
        sub = 'menu'
        return null
      }

      if (sub === 'menu') {
        const picked = menuHit(px, py)
        if (picked === 'balloon') {
          audio.play('tap')
          sub = 'balloon_stages'
        } else if (picked === 'pet') {
          startPet()
        }
        return null
      }

      if (sub === 'balloon_stages') {
        const picked = balloonStageHit(px, py, store.minigame().balloonUnlocked)
        if (picked !== null) startBalloonStage(picked)
        return null
      }

      if (sub === 'balloon') {
        if (done) {
          if (inRect(BALLOON_NEXT_RECT, px, py)) {
            if (cleared && currentStage < BALLOON_STAGES.length) {
              startBalloonStage(currentStage + 1)
            } else {
              startBalloonStage(currentStage)
            }
          } else if (cleared && currentStage < BALLOON_STAGES.length && inRect(BALLOON_RETRY_RECT, px, py)) {
            startBalloonStage(currentStage)
          }
          return null
        }
        const idx = hitBalloon(balloons, px, py)
        if (idx >= 0) {
          const { remaining, popped } = popBalloonAt(balloons, idx)
          balloons = remaining
          let pts = 0
          let hasSpecial = false
          for (const b of popped) {
            pts += balloonPoints(b.kind)
            if (b.kind === 'star' || b.kind === 'rainbow') hasSpecial = true
            particles = [...particles, ...burst(rng, b.x, b.y, b.kind === 'rainbow' ? 18 : 10)]
          }
          poppedCount += popped.length
          score += pts
          combo += popped.length
          audio.play(hasSpecial ? 'star' : popped[0]?.kind === 'heart' ? 'sparkle' : 'tap')

          const spec = stageSpec(currentStage)
          if (poppedCount >= spec.target) {
            finishBalloonStage(true)
          }
        } else {
          combo = 0
        }
        return null
      }

      // sub === 'pet'
      const act = petHit(px, py)
      if (!act) return null
      const { next, leveledUp, wishMatched, gainedExp } = applyPetAction(pet, act, rng)
      pet = next
      savePet()

      if (leveledUp) {
        const spec = petStageSpec(pet.stage)
        petToast = `🎉 ${spec.title}로 자랐어요! (${spec.emoji})`
        petToastMs = 2600
        audio.play('cheer')
        particles = [...particles, ...burst(rng, 180, 240, 28)]
        return null
      }

      if (act === 'dress') {
        petToast = '강아지 꾸미기를 바꿨어요!'
        audio.play('sparkle')
        particles = [...particles, ...burst(rng, 180, 250, 10, ['sparkle', 'star'])]
      } else if (act === 'feed') {
        petToast = wishMatched ? `부탁 완료! 맛있게 냠냠! (+${gainedExp})` : `냠냠! 맛있게 먹었어요 (+${gainedExp})`
        audio.play(wishMatched ? 'star' : 'wear')
        particles = [...particles, ...burst(rng, 180, 270, 10)]
      } else if (act === 'bath') {
        petToast = wishMatched ? `부탁 완료! 반짝반짝 목욕! (+${gainedExp})` : `보글보글 깨끗해졌어요 (+${gainedExp})`
        audio.play(wishMatched ? 'star' : 'sparkle')
        particles = [...particles, ...burst(rng, 180, 260, 12, ['sparkle', 'star'])]
      } else if (act === 'play') {
        petToast = wishMatched ? `부탁 완료! 신나는 공놀이! (+${gainedExp})` : `신나게 공놀이를 해요 (+${gainedExp})`
        audio.play('star')
        particles = [...particles, ...burst(rng, 180, 250, 12, ['star', 'confetti'])]
      } else if (act === 'sleep') {
        petToast = wishMatched ? `부탁 완료! 포근한 낮잠! (+${gainedExp})` : `새근새근 기운이 충전돼요 (+${gainedExp})`
        audio.play('wear')
        particles = [...particles, ...burst(rng, 180, 240, 8, ['sparkle'])]
      } else if (act === 'trick') {
        petToast = wishMatched ? `부탁 완료! ${pet.trickName} (+${gainedExp})` : `${pet.trickName} 잘했어요! (+${gainedExp})`
        audio.play('magic')
        particles = [...particles, ...burst(rng, 180, 240, 16, ['star', 'confetti'])]
      } else {
        petToast = `기분이 좋아서 멍멍! (+${gainedExp})`
        audio.play('tap')
        particles = [...particles, ...burst(rng, px, py, 8, ['heart', 'sparkle'])]
      }
      petToastMs = 1500
      return null
    },

    pointerMove(): void {},
    pointerUp(): void {},
    key(): void {},

    escape(): 'hub' | 'stay' {
      if (sub === 'balloon') {
        balloons = []
        particles = []
        sub = 'balloon_stages'
        return 'stay'
      }
      if (sub === 'pet') savePet()
      if (sub !== 'menu') {
        sub = 'menu'
        return 'stay'
      }
      return 'hub'
    },

    blur(): void {
      if (sub === 'pet') savePet()
    },

    label(): string {
      const p = store.minigame()
      return `풍선 ${p.balloonUnlocked}단계 · ${petStageSpec(p.pet.stage).title}`
    },

    track: () => 'show',
  }
}
