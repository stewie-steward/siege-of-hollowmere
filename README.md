# Siege of Hollowmere

A medieval card battle for the browser, built for phones. The dead of the Gravewood march on your keep: bring their barrow down before your walls fall.

**Play:** https://stewie-steward.github.io/siege-of-hollowmere/

## Themes
Three themes with the same rules, picked on the title screen or through the Menu button during a game:
- **Future samurai** (default): a neon citadel in the rain against the war machines of a dead city, with plasma blades, laser rain and a railgun.
- **Samurai**: a moonlit Japanese castle garden against oni and vengeful spirits (Knight becomes Samurai, Grave Troll becomes Oni).
- **Medieval**: a torch-lit keep against the dead of the Gravewood.

Pictures, names, colours, effects and sounds change with the style. A link ending in `?art=samurai` or `?art=future` opens straight in that style.

## How to play
- Tap a card, then a glowing place. Buildings go on the foundations beside your keep, soldiers on the rings in front.
- Gold grows each turn. From turn three on you draw two cards a turn. Spare gold buys another card: 2 gold, one more for each further card in the same turn. A hand holds five.
- **Farm** +1 gold a turn, **Smithy** +1 attack for new soldiers, **Chapel** heals your keep 2 a turn, **Watchtower** shoots a foe for 1 a turn.
- Soldiers wait one turn. Then tap one and tap its target. You need not wait for a blow to end before the next order.
- Foes with a shield must be struck first, and foes must strike your shields first. Longbows take no return blow. The battering ram does triple damage to buildings.
- **Arrow Storm** hurts every foe, **Blessing** strengthens a soldier, the **Trebuchet** crushes one foe.

## Levels and records
| | Enemy base | Extra enemy gold a turn |
|---|---|---|
| Easy | 16 | 0 |
| Normal | 16 | 1 |
| Hard | 20 | 2 |

The first hand is drawn by chance, with at least one cheap soldier. Wins, the row of wins and the best siege of each level stay on your device, and so do the running siege and the sound setting.

## For developers
`sim.js` holds the rules without pictures (seeded, runs in node), `game.js` shows them. `node test/rules.js` checks the rules, `node test/balance.js` lets simple plans play hundreds of sieges. A change of the rules raises `VERSION` in `sim.js`; running sieges of an older version are dropped.
