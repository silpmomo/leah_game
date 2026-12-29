# 음원 만들기

`public/audio/*.mp3` 를 만드는 스크립트. 게임을 돌리는 데는 필요 없고, 곡이나
효과음을 고칠 때만 쓴다.

필요한 것: ffmpeg · Python(`numpy scipy soundfile`) · `npm i --no-save js-synthesizer` ·
MuseScore 저장소의 `share/sound/MS Basic.sf3`.

```bash
export FONT="/받은/자리/MS Basic.sf3"
python tools/audio/bgm.py closet
python tools/audio/bgm.py show
python tools/audio/sfx.py
python tools/audio/encode.py     # wav → public/audio/*.mp3
```

BPM 이나 마디 수를 바꾸면 `src/core/audio.ts` 의 `TRACKS` 도 같이 고친다.

## 악기 샘플 출처 (MIT)

MuseScore_General (MS Basic) — Copyright (c) 2018-19 S. Christian Collins.
FluidR3Mono — Copyright (c) 2014-17 Michael Cowgill.
Fluid (R3) — Copyright (c) 2000-02, 2008 Frank Wen.
Temple Blocks — Copyright (c) 2002 Ethan Winer.
Drumline Cymbals — Copyright (c) 2016 Michael Schorsch.

전문은 [LICENSE-soundfont.md](LICENSE-soundfont.md). 곡과 효과음은 이 게임을 위해 새로 만들었다.
