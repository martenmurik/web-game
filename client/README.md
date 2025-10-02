# Top-Down Shooter 🔫💰

A fast-paced 2–4 player **real-time browser top-down shooter** with 3-minute rounds. DOM-only rendering (no canvas), smooth `requestAnimationFrame` loop, and a Node.js WebSocket backend.

👉 Play it online: [https://top-down-shooter.duckdns.org](https://top-down-shooter.duckdns.org)

---

## Quickstart ⚡

```bash
git clone <repo-url>
cd client
# install dependencies (also installs server deps via postinstall)
npm install

# start client
npm start

# in a new terminal:
cd ../server
npm start

# Open localhost:3000 to play
```

---

## What the game is 🎮

- **Type:** real-time multiplayer top-down arena shooter
- **Players:** 2–4 human players (multiplayer only)
- **Rounds:** fixed 3 minutes; winner is player with **most kills**
- **End of match:** players can vote to continue or return to lobby
- **Rendering:** DOM elements only, updated with `requestAnimationFrame` at 60 FPS
- **Server:** Node.js with WebSockets, no DB — purely in-memory state

---

## Lobby & Match Flow 🏁

- Players start by entering a **name** and either **creating** or **joining** a lobby
- **Host:**

  - Creates a room; gets a room code to share (player can copy a code with the copy button only when the site is https or localhost)
  - Can start the game when ready

- **Joiners:**

  - Enter lobby ID + name to join
  - See all players in lobby

- Once 2–4 players are present, host can start the match

---

## Controls ⌨️

| Action        | Key(s)     |
| ------------- | ---------- |
| Move          | W, A, S, D |
| Run           | Shift      |
| Shoot         | Mouse LMB  |
| Switch Weapon | 1, 2, 3    |
| Collect Chest | E          |
| Menu          | Escape     |
| Scoreboard    | Tab        |

---

## Core Mechanics 🔥

### Shooting

- Client emits projectile → server simulates movement & collision
- Server broadcasts updated projectile positions every tick
- Weapon cooldowns handled client-side
- Muzzle flash effect lights up environment briefly on shot

### Weapons

- Hotbar at bottom of screen
- Buy weapons with earned money by pressing **1–3** or clicking
- 3 available weapons:

  - **Pistol** (default)
  - **Shotgun** (fires multiple projectiles per shot)
  - **Rifle** (faster fire rate)

- All projectiles deal the same damage

### Chests

- Server maintains exactly 5 active chests
- Spawn requests initiated by client when <5 exist
- Players must **shoot chest first**, then press **E** nearby to collect
- Rewards: instant money

### Scoreboard

- Shows: **Kills**, **Deaths**, **K/D ratio**
- Visible at all times, detailed version on **Tab**

---

## UI & Effects 🎨

- **HUD:** health bar, weapon hotbar, money counter, timer
- **Lobby:** player overview + ready/start controls
- **Pause/Resume/Quit/Rejoin** support
- **Audio:**

  - Shooting (different per gun)
  - Chest hit & pickup
  - Taking damage & enemy hit feedback
  - Lobby music, in-game music
  - Menu clicks & weapon purchases

---

## Networking & Synchronization 🔁

- **Transport:** WebSockets (server authoritative)
- **Unified player update flow:**

  - Position (`x, y`)
  - Movement state (for animation)
  - Weapon angle (for torso rotation)
  - Projectile firing (server appends to global list)
  - Weapon switching

Server validates updates and broadcasts room state (`emitPlayers`).

---

## Where to Look in Codebase 👀

### Client

- `client/src/hooks/useGameEvents.js` — handles incoming server events
- `client/src/hooks/useWeaponShooting.js` — emits projectile updates
- `client/src/hooks/useMovement.js` — emits player movement
- `client/src/components/Shop.jsx` — weapon purchases / hotbar logic
- `client/src/components/Scoreboard.tsx` — scoreboard, leave-room, continue-vote
- `client/src/components/Player.jsx` — listens to `player-update` for shooting animations
- `client/src/App.jsx` — lobby/game view routing
- `client/src/Game.jsx` — main rendering & loop logic

### Server

- `server/server.js` — single Node.js file with all socket events and logic (player movement, collision, chest spawning, match timer, votes)

---

## How to play 🌐

- Online at: [https://top-down-shooter.duckdns.org](https://top-down-shooter.duckdns.org)
- Locally: run client + server separately as per quickstart instructions

---

## Future Improvements 🚀

- Add map variety and destructible terrain
- More weapons (sniper, SMG, explosives)
- Power-ups (speed boost, shields)
- Spectator mode for eliminated players
- Persistent leaderboards (would require DB integration)

---
