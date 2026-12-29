# Siege of Hollowmere

A medieval card battle for the browser, built for phones. The dead of the Gravewood march on your keep: bring their barrow down before your walls fall.

**Play:** https://stewie-steward.github.io/siege-of-hollowmere/

## Themes
Three themes with the same rules, under Settings > Video:
- **Future samurai** (default): a neon citadel in the rain against the war machines of a dead city, with plasma blades, laser rain and a railgun.
- **Samurai**: a moonlit Japanese castle garden against oni and vengeful spirits (Knight becomes Samurai, Grave Troll becomes Oni).
- **Medieval**: a torch-lit keep against the dead of the Gravewood.

Pictures, names, colours, effects and sounds change with the theme. A link ending in `?art=samurai` or `?art=medieval` opens straight in that theme. A link ending in `?demo` shows every picture and effect; `?demo=scene&theme=samurai` shows one still scene.

## Menu
Play, Continue, Leaderboard and Settings. The level and your name are under Settings > Game, sound under Audio, fewer effects and battery saver under Video. The button at the top right of the field opens the menu; the siege waits while it is open.

## How to play
- Tap a card, then a glowing place. Buildings go on the foundations beside your keep, soldiers on the rings in front.
- Gold grows each turn. From turn three on you draw two cards a turn. Spare gold buys another card: 2 gold, one more for each further card in the same turn. A hand holds five.
- **Farm** +1 gold a turn, **Smithy** +1 attack for new soldiers, **Chapel** heals your keep 2 a turn, **Watchtower** shoots a foe for 1 a turn.
- Soldiers wait one turn. Then tap one and tap its target. You need not wait for a blow to end before the next order.
- Foes with a shield must be struck first, and foes must strike your shields first. Longbows take no return blow. The battering ram triples its own attack against buildings (bonuses from a smithy or blessing are added once). A broken crypt takes 4 life from the enemy base. Every siege has one of five enemy traits, shown at the start and never the same twice in a row. With no soldier left against four or more foes you can give up.
- **Arrow Storm** hurts every foe, **Blessing** strengthens a soldier, the **Trebuchet** crushes one foe.

## Levels and records
| | Enemy base | Extra enemy gold a turn |
|---|---|---|
| Easy | 16 | 0 |
| Normal | 16 | 1 |
| Hard | 20 | 2 |

The first hand is drawn by chance, with at least one cheap soldier. A new level counts from the next siege.

## Leaderboard and replays
The best 20 sieges stay on your device. A win beats any loss, an earlier turn beats more life left, and the score counts double on Normal and triple on Hard. A loss scores the damage done to the enemy base. Wins, the row of wins and the best siege of each level are shown above the list.

Every siege has a replay code: watch it from the leaderboard or the end screen, copy it and send it on, or paste one under Settings > Replay. While watching you can pause, run at double or fourfold speed and leave at any time.

The running siege is kept and can be continued after closing the page.

## For developers
`sim.js` holds the rules without pictures (seeded, runs in node), `game.js` shows them, `index.html` connects them to the shared menu. `node test/rules.js` checks the rules, `node test/balance.js` lets simple plans play hundreds of sieges. A change of the rules raises `RULES` in `sim.js`; running sieges and replay codes of an older version are dropped.

## Development

This repository is a mirror: the game is developed elsewhere and published here as full source, so changes made directly here are not kept.

No build step: serve the folder and open it (`python3 -m http.server`). Tests run with Node:

```sh
node test/rules.js
```
