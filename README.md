# Game night

Browser games for one or two players on one keyboard. Play: https://rakandouli.github.io/dgame/

| File | What it holds |
|---|---|
| `index.html` | Start page, pick screen and styles |
| `core.js` | Characters, hair, clothes, saving, keys, sound, main loop |
| `heel-fight.js` | Heel fight |
| `air-hockey.js` | Table hockey, one or two pucks |
| `boxing.js` | Boxing, four keys each |
| `stress-boxing.js` | Stress boxing, one player, first person |

## Add a game

1. Create `my-game.js` and wrap it in `{ }` so its names stay private.
2. Call `addGame({...})` with:
   - `id` (used in the link, `#my-game`), `name`, `blurb` (start page), `how` (pick screen)
   - `keys`: two HTML strings, the controls for each player
   - `cast`: two characters for the start page picture, such as `[{c:0,w:0},{c:5,w:0}]`
   - `layout()`: set `S` (scale), `ox`, `oy` from the screen size `W`, `H`
   - `start()`: set up a match. Make players with `player(0,{x:..})` and store them in `ps`
   - `step(dt)`: move everything, 120 times a second. Read held keys from `keys[i].l .r .u .d .x`
   - `key(i,k)`: optional, called once when a key goes down
   - `hud()`: two of `{on, max, text}` for the score bars
   - `demo()`: a nice still moment for the start page picture
   - `draw()`: draw it. `figure(p)` draws a character at 0,0
   - `weapons:true` to show the weapon tab, `skate:true` for skates and a stick, `bare:true` for empty hands, `box:true` for boxing gloves
   - `solo:true` for one player: the pick screen then shows only the opponent
   - `color` for its start page card, and `options` for choices on the pick screen (see `air-hockey.js`)
3. When someone wins, set `wins` and call `matchOver(i)`. If `bot` is true, the computer plays player 1.
4. Add `<script src="my-game.js"></script>` at the end of `index.html`. The start page picks it up by itself.

To try it locally, open `index.html` in a browser.
