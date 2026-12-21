# Fourteen Doors

A short autobiographical game about altered states, what they cost, and finding level ground. Built in a day for the Toronto Game Jam (Chroma Awards).

## Play

- `index.html` is the 3D first-person game. Open it in a current desktop browser, or serve the folder with any static host.

It needs the `3d/` folder beside it (models, audio and a vendored three.js r128). Two fonts come from Google Fonts; without them it falls back to system type.

### 3D controls

Click to look, WASD to walk, Shift to hurry, hold E to act or step through a door, Esc or P to pause (look speed, sound, calm visuals). Arrow keys also turn and walk. On a phone the left half of the screen is a thumbstick and the right half looks around.

### 3D objective

Each of the four days has a joy goal. Reach it and get to bed before midnight to keep the day. Keep three of four days. The game ends early if the family finds out or the habit meter fills.

### How a day goes

1. **Morning.** Three intentions are dealt; keep one until midnight (`INTENT` in `house.js`).
2. **Ordinary things.** Seven tasks, each its own small game: typing, guitar, a conversation, pouring, the shower tap, shouting at the referee, shooting hoops. Doing them well in a row builds flow, up to x3. Whatever is in your blood bends all of them.
3. **The doors.** Fourteen doors stand around the house. Step through one and you are in its world, with its own rule and its own live-synthesised music. Leave whenever you like. Stay after it starts closing and the lights are worth more, but the well drains, and if it closes on you, you come back not in control. Someone may knock while you are gone.
4. **Night.** The day is scored. The doors you opened stand open at the ending.

## Layout

| Path | What |
| --- | --- |
| `index.html` | Built 3D game |
| `3d/src/` | 3D source: `game3d.js` (logic and three.js scene), `props.js` (loads the generated GLB props into the house), `sound.js` (generated music beds, ambience and voice), `house.js` (tuning, tasks, people, story text), `post.js` (screen effects), `worlds.js` (doors, the title hall and the fourteen playable worlds), `jobs.js` (the seven task games and Mom's dialogue), `skill.js` (the needle check for acting normal), `tex.js` (procedural textures and decor), `data.js` (substances, pairings, story text), `shaders.js` (the fourteen worlds), `audio.js` (synth and sequencer), `style.css` + `house.css`, `index.html` template |
| `3d/assets/` | Furniture, doors and the family figure as GLB, generated with Meshy (text-to-3D, PBR) and compressed with gltf-transform (1k WebP textures) |
| `3d/audio/` | Music beds, ambience, sfx and voice lines generated with ElevenLabs: `music/`, `sfx/`, `voice/` (+ `manifest.json` mapping lines to files) |
| `3d/vendor/` | three.js r128, GLTFLoader and SkeletonUtils (MIT) |
| `3d/tools/` | `meshy_props.py` and `eleven_audio.py`: regenerate the assets above. They read the API keys from `MESHY_KEY` / `XI` env vars |
| `design-system/project/` | Tokens, brand book and component previews. Note: it still documents the original serif and mono type; the 3D game has since moved to Syncopate and Chakra Petch. |

## Build

Needs Node, no dependencies.

```
node 3d/build.js   # writes index.html
```

## Editing the story

All narration is placeholder text written in the first person. Replace it with your own in `3d/src/data.js` (captions and lessons per substance, pairing lines) and `3d/src/house.js` (`STORY`, `SAY`, `ENDINGS`, task lines), and `3d/src/jobs.js` (`PAGES`, `TABLE`).

Lines without a recording are shown as text only; `3d/tools/eleven_audio.py` makes new ones.
