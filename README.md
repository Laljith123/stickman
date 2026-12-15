# Odd Genius: stick-figure story shorts

Everything visual is built from code in Blender 5.3 (EEVEE), with no AI images or video:
code-drawn faces and costumes, procedural props and sets, synthesized SFX, code-composed music, and the
free Montserrat font (OFL). There are no third-party tracks or models, so there is nothing for Content ID to claim.

Look: characters are flat 2D drawings (unlit "cel" material + ink outline) that always turn to face the camera
(max 3/4 turn), like cutouts in a 3D world. The backgrounds are lit 3D: rippled sand, cracked mud plaster,
mesas on the horizon, clouds, and scattered shrubs, grass and pebbles.

```
channel/CHANNEL_PLAN.md        positioning, look, backlog of 10 stories
STYLE_BREAKDOWN.md             analysis of the reference shorts (sample/)
pipeline/
  faces.py                     draws the 16-expression face atlas  -> assets/faces/atlas.png
  costumes.py                  draws costume fronts (2D cartoon details) -> assets/costumes/atlas.png
  music.py                     composes an original background track in code -> <episode>/music.wav
  sfx.py                       synthesises whoosh/pop/thud/crack/wind -> assets/sfx/
  blender/sm/core.py           materials, outline, lights, camera, render settings
  blender/sm/rig.py            Stick character (pose, walk, talk, blink, hold props)
  blender/sm/props.py          terrain, tower, wall, ditches, houses, well, stall, camel, bed, ice...
  blender/run_shot.py          renders one shot (still | preview | final)
  render_all.sh                renders all/selected shots of an episode
  timing.py                    voice -> word timings -> timing.json + captions.ass
  assemble.py                  dissolves + captions + voice/SFX/music mix -> MP4
episodes/01-ice-man/
  script.md  elevenlabs.md  shots.py (shot list + caption keywords + SFX cues)  build.py (sets + 30 shots)
  upload.md                    title/description to paste when YOU upload
```

## Making an episode
```bash
# 1. put the ElevenLabs file in the episode folder as voice.wav (or voice.mp3), optional music.mp3
python pipeline/timing.py episodes/01-ice-man --voice episodes/01-ice-man/voice.wav
python pipeline/music.py episodes/01-ice-man --mood desert      # quirky (EP01) | desert | curious | mystery
# 2. low-res animatic to check timing (about 10 min)
bash pipeline/render_all.sh episodes/01-ice-man preview
python pipeline/assemble.py episodes/01-ice-man preview
# 3. final 1080x1920 (about 1-2 h on the RTX 3050 Ti)
bash pipeline/render_all.sh episodes/01-ice-man final
python pipeline/assemble.py episodes/01-ice-man final
```
To re-render a single shot after a fix, run `bash pipeline/render_all.sh episodes/01-ice-man still s08` (or `preview s08`).
