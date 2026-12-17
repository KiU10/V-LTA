# V-LTA

# VØLTA

A playable 3D 4v4 street-football game built with Three.js, Rapier physics, and Vite.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Use a modern desktop browser or iPad Safari.

## Controls

### Desktop
- WASD — move
- Mouse — look
- Shift — sprint
- E — pass
- Left mouse hold/release — charge and shoot
- Q — skill move
- F — switch player
- C — tackle
- Escape — pause

### iPad / touch
- Left joystick — movement
- Right side — camera look
- PASS, SHOOT, SKILL, SWITCH — gameplay actions
- SPRINT — hold to sprint

## Build

```bash
npm run build
npm run preview
```

## GitHub Pages

Build the project and publish the `dist` directory as the Pages artifact. If the repository is served below a subdirectory, set Vite's `base` in `vite.config.js` (for example `base: '/V-LTA/'`) before building.

## Development checklist

- [x] Three.js/Vite foundation
- [x] Urban cage court, goals, lighting, and markings
- [x] First-person desktop and touch camera
- [x] Rapier ball physics
- [x] Movement, sprinting, passing, shooting, possession, and tackle checks
- [x] 4v4 teams with support, press, marking, and goalkeeper logic
- [x] Skill-camera transition and skill animation
- [x] Scoreboard, timer, start, pause, goal, and end states
- [x] iPad touch controls

## Environment and assets

The arena environment is implemented procedurally in `src/environment/` and is kept separate from gameplay. It uses reusable Three.js materials and geometry for concrete, court markings, cage fencing, goals, buildings, street props and warm lighting.

No external model is declared as a runtime dependency unless it has been downloaded locally and its dimensions, license and scene compatibility are verified. The curated Mint and itch source pages were reviewed as candidate libraries, but no GLB was downloaded or locally integrated because the final asset files could not be verified and inspected in this environment. The displayed ball and environment props are therefore procedural alternatives.