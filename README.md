# LAST CHAMBER

A supernatural tabletop survival game rendered with Three.js. The server controls hidden pulses, turn timing, bot decisions, results and progression.

## Run

Requires Node.js 18 or newer.

```sh
npm install
npm start
```

Open http://localhost:3000. Use `PORT=4000 npm start` to change the port.

## Railway deployment

`railway.json` configures the Node service and `/health` check. Connect this project to Railway through the Railway CLI or a GitHub repository, then generate a public domain in the service settings. For persistent profiles, attach a Railway volume mounted at `/data` and set `CHAMBER_DATA_DIR=/data`. Local profile data is excluded from Railway uploads.

## Play

Choose Practice for one human and one echo. Private rooms and Quick Match pair two human players. Share the room code and server address with the other player. Separate browser profiles or devices provide separate identities.

For LAN play, use the host computer's LAN address instead of localhost. Internet play requires a reachable server host. The server uses polling for shared state and server timestamps for synchronized transitions.

Choose a role in the lobby, ready up and start. On your turn, take one optional intelligence action, aim at a living presence and confirm the spectral release. The server determines the pulse outcome. Quiet pulses restore focus, while flares remove a soul shard and reset the sequence. The last surviving presence wins. Click a living seat during your turn to preselect it. Sound is optional.

Turns last 10 seconds by default. Set `TURN_SECONDS` to a value from 5 to 60 when starting the server to change the duration. A missed turn passes without releasing a pulse.

## Records

Profiles, achievements, recent match history and ranking points are stored in `data/profiles.json`. Roles unlock through completed matches. Practice grants role progress without ranking points. Repeated ranked matches with the same human group are limited to three starts per day while the server is running.

Rooms and matchmaking live in memory and expire on server restart. Keep one server process for a shared pool. Back up the profile file to retain progression. A disconnected player is eliminated after 60 seconds without a state update.

Three.js is bundled locally under `public/vendor` with its license. WebGL is required for the 3D scene; controls remain available if rendering is unavailable.
