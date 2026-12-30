# Steam store page – draft

Copy each section into Steamworks → Edit Store Page. Character limits are Steam's.

**Før publisering (fra Steams dokumentasjon, partner.steamgames.com/doc/store):**
- Etter godkjenning: trykk «Post as Coming Soon». Siden må være synlig i minst 14 dager før lansering.
- Bare det som finnes ved lansering skal stå på siden; skjermbildene skal vise spillet (ingen
  konseptkunst eller reklametekst); kapslene må ha lesbar tittel. Ingen lenker i beskrivelsen.
- Bygget må starte på alle operativsystemer som er oppgitt: oppgi bare Windows til Linux-bygget er
  prøvd (Steam Deck kjører Windows-bygget via Proton).
- Navnet kan ikke endres etter første gjennomgang.
- Bildene: `release/steam/` (`npm run steam:capsules -- <bredt bilde> [høyt bilde]`, se `docs/desktop.md`).
- Steam Auto-Cloud (Steamworks → Application → Steam Cloud → Auto-Cloud):
  - Windows: Root `WinAppDataRoaming`, Subdirectory `Liminal Simulator/saves`, Pattern `*.json`
  - Linux: Root `LinuxXdgConfigHome`, Subdirectory `Liminal Simulator/saves`, Pattern `*.json`
  - Tips: hvis du vil la grafikkinnstillinger være lokale per PC/Steam Deck, list de øvrige filene hver for seg (`rooms.json`, `draft.json`, `progress.json`, `daily.json`, `runs.json`, `chalk.json`, `arcade.json`, `noclip-photos.json`) i stedet for `*.json`.

## Short description (max 300 characters)

Slip through a storeroom wall into 100 liminal levels, unwind in a snowy mountain pool hall, challenge an empty chair at a brutal original board game, or build your own rooms in 2D and walk them in 3D. Procedural lighting, water and sound — from quiet nostalgia to Nightmare.

## About This Game

**Liminal Simulator is an exploration game, cozy sanctuary, and 2D-to-3D sandbox for empty, in-between places.**

Everything is built for that strange, quiet feeling of a space after everyone has left: humming fluorescent lights, damp carpet, tiled pools that go on too long, 1980s malls, silent airports at night, and a warm mountain pool hall with snow outside the glass. Textures, baked lighting, sound effects and 13 adaptive ambient music families are generated directly by the game, so every space looks and sounds like it belongs there.

**Noclip – a hundred fixed levels**
- Begin in an ordinary furniture store and walk seamlessly through the black mark on the storeroom wall
- Journey through 100 curated levels — with 100 letters pinned along the way, hidden Surveyor tapes and ringing phones that each play a unique call
- Explore 30 distinct environments: classic yellow corridors, tiled poolrooms, an 80s shopping mall, playable arcade cabinets, subways, an empty cinema, an iron conservatory, a concrete megacity seen through 15× binoculars, underwater dive passages, and a glowing 80s neon minigolf hall
- Draw your own trail with chalk on the walls, track an expanding map, and choose how unsettling the journey gets — from *Normal* to *Nightmare*

**Pool Day – a warm place to stay**
- A handcrafted indoor pool hall in the mountains with snow, pines, lit cabins and northern lights outside the glass
- Swim through the strip curtain out into a steaming open-air hot spring in the falling snow, step into the glass sauna and ladle water onto the hot stones, or leap off the springy diving board to dive for sunken rings
- Drift across the waves in a floating pool ring, run the 14-button control desk (real waves, jets, bubbles, rain shower, lights, snowfall, duck races, RC toy boat), and collect 96 kinds of rubber ducks riding the slide and conveyor belt
- Keep the fireplace burning, watch the retro wall thermometer track indoor and outdoor temperatures, and stay past midnight to see what changes

**LIMEN – the brutal board game against the empty chair**
- Hidden in both Noclip and Pool Day sits a walnut parlor table with an original 7×7 strategy game called **LIMEN**, where every piece flips between *Lit (☀)* and *Shadow (☾)* on every move and every capture tears open an impassable void across the board
- Play against an unforgiving, 100% fair tactical opponent with opening variety, an illustrated in-game field manual, and shareable match notation
- Few will win — those who do earn **The Brass Keeper**, a usable relic that reveals hidden paths and lets you slip through locked doors and thin walls in Noclip

**Build and share (Live 2D-to-3D Editor)**
- Draw multi-storey buildings (up to eight floors) on a 1 m grid and watch them appear in 3D as you draw
- Place walls, pools with real waves, curved bridges, stairs, escalators, elevators, ladders, crawlways, mezzanines, water slides, diving boards, trampolines, and hundreds of objects across every major theme
- Generate whole buildings in any theme and make them your own — or press *Make it wrong*
- Save rooms locally, export files, or share a whole building as a link

**More ways to play**
- **Night Shift:** watch eight wings on security cameras from a glass guard room and keep the shadow away until 6 AM
- **Spot the wrong:** the same corridor again and again — turn back if anything changed
- **The Descent:** one life, one dying flashlight battery, ever deeper
- **Endless:** random multi-floor levels with your choice of *VHS Tapes*, *Lights Out* (restore the fuse boxes), or *Free Walk*
- **Five moods**, Photo mode with optional VHS filter, and Dream walk autopilot

## Features (short list for the sidebar / capsule)

- 100-level Noclip journey with 100 letters, 12 Surveyor tapes, playable arcades, neon minigolf and shifting moods
- Pool Day: cozy mountain pool hall with waves, diving, glass sauna, open-air snow hot spring, 14-button desk and 96 ducks
- LIMEN: a brutally hard original 7×7 board game against an empty chair, with an unlockable relic for Noclip
- Live 2D-to-3D multi-storey room editor with curved bridges, generators and hundreds of objects
- Four extra modes: Night Shift, Spot the wrong, The Descent, and Endless (VHS Tapes / Lights Out / Free Walk)
- Procedural textures, baked lighting, realistic water, physics, sound and 13 adaptive synthesized music styles
- 45 Steam-ready achievements and partial controller support (Xbox / PlayStation / Steam Deck)
- Languages: English, German, French, Spanish and Brazilian Portuguese

## Tags (suggested, most important first)

Liminal Space, Exploration, Walking Simulator, Atmospheric, Level Editor, Sandbox, Psychological Horror, Procedural Generation, First-Person, Indie, Relaxing, Surreal, Board Game, Building, Singleplayer, Retro.

## System requirements (estimates – check on a low-end PC and a Steam Deck before publishing)

| | Minimum | Recommended |
|---|---|---|
| OS | Windows 10 64-bit | Windows 11 64-bit |
| Processor | Dual-core 2.5 GHz | Quad-core 3 GHz |
| Memory | 4 GB RAM | 8 GB RAM |
| Graphics | WebGL 2 capable, e.g. Intel UHD 620 / GeForce GTX 750 | GeForce GTX 1060 / Radeon RX 580 or better |
| Storage | 600 MB | 1 GB |

Linux / SteamOS: same requirements (Steam Linux Runtime, launched with `--no-sandbox`). List it only once the Linux build has been tested – until then, Windows only (Steam Deck via Proton).

## Content survey

- **Mature content:** no violence, gore, nudity or language. Mild psychological horror: darkness, flickering lights, sudden sounds and a shadowy figure in the stronger moods (can be turned down to *Normal* or avoided altogether). Includes a photosensitivity warning on startup.
- **AI-generated content:** **None (0% AI-generated content).** All background music is 100% synthesized in code (`src/audio/harmonic-synth.js`, `src/core/harmonic-music.js`), the single voice line (`speech/come_back_saturday.mp3`) is human-recorded, the 3D models are credited CC0 / CC BY sources, and procedural generation of rooms, textures, lighting, music and sound effects is ordinary game code. You can safely check **No AI-generated content** in Steamworks.
- **Third-party credits:** listed in the game (Main menu → About & credits).

## Early Access questionnaire (hvis du velger Early Access; hopp over ved direkte 1.0)

### Why Early Access?
Liminal Simulator is already a complete, playable experience with a 100-level Noclip journey, a deeply interactive Pool Day sanctuary, the original LIMEN board game, a live 2D-to-3D room editor and four additional game modes. Early Access lets me shape the road to 1.0 together with players — tuning atmosphere, pacing, performance across different PCs and Steam Deck, and expanding the editor and handcrafted spaces based on real feedback.

### Approximately how long will this game be in Early Access?
Around 6 to 12 months, depending on community feedback and how much new content is added before 1.0.

### How is the full version planned to differ from the Early Access version?
The core of the game is already complete. Towards 1.0, the focus is on polish and depth: upgraded 3D props, more handcrafted details in Noclip and Pool Day, additional editor tools and objects, full Steam Achievements & Cloud integration, and Steam Deck polish.

### What is the current state of the Early Access version?
Fully playable from start to finish: all 100 fixed Noclip levels with 100 letters and a complete ending; Pool Day with waves, diving, sauna, outdoor hot spring and 96 collectible ducks; the complete LIMEN board game with field manual and unlockable Brass Keeper relic; live 2D-to-3D multi-storey editor; four extra modes (Night Shift, Spot the wrong, The Descent, Endless); 45 achievements; partial controller support; and five languages.

### Will the game be priced differently during and after Early Access?
The price may increase slightly when leaving Early Access to reflect the additional content and polish added during development.

### How are you planning on involving the Community in your development process?
Players can send suggestions and bug reports directly from inside the game (via the built-in Suggestions button), as well as through the Steam Community Hub and Discussions.

## Steamworks Achievements (45)

Matches `ACHIEVEMENTS` in `src/core/achievements.js` and `desktop/steam.mjs` 1:1 (6 hidden).

| API Name | Display Name | Description | Hidden |
|---|---|---|---|
| `NOCLIPPED` | You noclipped | Lean through the wall in the storeroom. | No |
| `FIRST_LETTER` | The first letter | Take down Ellis's first letter. | No |
| `TEN_LETTERS` | Ten letters | Find ten letters. | No |
| `FIFTY_LETTERS` | Halfway, or hardly started | Find fifty letters. | No |
| `ALL_LETTERS` | All hundred | Find every letter. | Yes |
| `ELLIS_SAYS_HELLO` | Ellis says hello | Carry the letters out. | Yes |
| `LEVEL_10` | Further in | Reach level 10. | No |
| `LEVEL_25` | Deep in | Reach level 25. | No |
| `LEVEL_50` | The deep levels | Reach level 50. | No |
| `ONE_KM` | A long walk | Get a kilometre in, in one walk. | No |
| `BACK_TO_STORE` | Saturday, still | Walk back to the store from level 10 or deeper. | No |
| `IN_THE_DARK` | In the dark | Reach level 10 without the flashlight. | No |
| `TILED_CATHEDRAL` | The Tiled Cathedral | Find the cathedral of tiles. | No |
| `EVERY_POOL` | Every pool | See every kind of Poolrooms. | No |
| `PEACHES` | Leave the tin | Find the tin of peaches. | Yes |
| `IT_LOOKS_TIRED` | It looks tired | Find the tall one by the door. | Yes |
| `IT_ONLY_ARRIVES` | It only arrives | Look away from the tall one. | Yes |
| `ANSWERED` | Somebody's calling | Answer a ringing phone. | No |
| `SPARE_KEY` | The spare key | Find a key and open the door it fits. | No |
| `SUBWAY_SEEN` | Last train | Step onto a subway platform. | No |
| `CINEMA_SEEN` | Late show | Find the empty cinema. | No |
| `CONSERVATORY_SEEN` | Under glass | Step into the conservatory. | No |
| `BROADCAST_READ` | Please stand by | Read a strange television broadcast. | No |
| `PROP_TRIED` | Quarter eater | Try a machine or object along the way. | No |
| `ROOM_SHIFTED` | Changed its mind | Have a room rearrange itself behind your back. | No |
| `SURVEYOR_FIRST` | Field notes | Find a hidden Surveyor tape. | No |
| `SURVEYOR_ALL` | Every frequency | Find all twelve Surveyor tapes. | No |
| `POOL_FIRST_LIGHT` | First light | Stay at the pool until the sun comes up. | No |
| `POOL_THOUSAND` | A thousand ducks | Watch a thousand ducks go down the slide. | No |
| `POOL_GOLDEN` | Shiny | Find the golden duck. | No |
| `POOL_FLOCK` | The whole flock | Collect every kind of duck. | No |
| `POOL_MOMENTS` | Just right | Find every moment at the pool. | No |
| `POOL_BEAR` | A visitor | Watch the hillside on a quiet afternoon. | No |
| `POOL_MEETING` | Three in the morning | Stay up very late at the pool. | No |
| `POOL_RACE` | Lucky guess | Pick the winner of a duck race. | No |
| `POOL_HIDDEN` | Hide and seek | Find every duck hidden in the pool hall. | No |
| `SHIFT_FIRST` | Six in the morning | Survive your first night on Night Shift. | No |
| `SHIFT_ALL` | Full week | Survive all seven nights on Night Shift. | No |
| `SPOT_ESCAPE` | Good eye | Escape Spot the wrong. | No |
| `SPOT_FAST` | Nothing gets past you | Escape Spot the wrong in under three minutes. | No |
| `DESCENT_DEEP` | Into the dark | Reach level 5 in The Descent. | No |
| `DESCENT_ABYSS` | No way back up | Reach level 10 in The Descent. | No |
| `ENDLESS_LIGHTS` | Power restored | Restore power to a level in Lights Out. | No |
| `LIMEN_VICTORY` | Across the Threshold | Defeat the empty chair at LIMEN. | No |
| `LIMEN_CHECKMATE` | No Escape | Checkmate the empty chair at LIMEN. | Yes |
