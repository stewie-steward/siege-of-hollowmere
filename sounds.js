/* the sounds of the siege, as data for audio.js; which of them a theme uses is named in game.js (sfx) */
(function (root) {
  'use strict';
  const osc = (w, f, t, v, to, d) => ({ w, f, t, v: v * .6, to, d });
  const noise = (t, v, f, to, type, d) => ({ w: 'noise', f, t, v: v * .6, to, type: type || 'lowpass', d });
  root.SOUNDS = {
    card: [noise(.09, .18, 3000, 1200, 'bandpass')],
    coin: [osc('triangle', 1320, .12, .1), osc('triangle', 1760, .18, .08, 0, .06)],
    summon: [osc('sine', 150, .3, .5, 45), noise(.25, .25, 500, 100)],
    hit: { prio: 2, layers: [noise(.18, .45, 2500, 200), osc('square', 110, .22, .15, 50), osc('sawtooth', 900, .1, .05, 300)] },
    arrow: [noise(.22, .2, 900, 4500, 'bandpass')],
    boom: { prio: 2, layers: [noise(.8, .7, 1400, 60), osc('sine', 80, .7, .6, 28)] },
    magic: [523, 659, 784, 1047].map((f, i) => osc('sine', f, .5, .09, 0, i * .07)),
    die: [noise(.45, .25, 900, 90), osc('sawtooth', 240, .45, .06, 60)],
    horn: [osc('sawtooth', 196, .5, .06), osc('sawtooth', 294, .7, .05, 0, .22)],
    groan: [osc('sawtooth', 98, .9, .09, 70), osc('sawtooth', 147, .9, .05, 104)],
    win: { prio: 2, layers: [392, 523, 659, 784].map((f, i) => osc('triangle', f, .8, .14, 0, i * .16)) },
    lose: { prio: 2, layers: [294, 262, 220, 147].map((f, i) => osc('sawtooth', f, .9, .07, 0, i * .26)) },
    // samurai
    taiko: [0, .2, .34].flatMap((d, i) => [osc('sine', i ? 118 : 88, .5, .7, 44, d), noise(.07, .3, 1100, 200, 'lowpass', d)]),
    drum: [osc('sine', 92, .55, .75, 46), noise(.09, .35, 900, 150)],
    pluck: [osc('triangle', 392, .45, .16, 386), osc('sine', 784, .2, .05)],
    // future samurai: blips, lasers and a railgun
    blip: [osc('square', 1046, .07, .05), osc('sine', 1568, .09, .06, 0, .04)],
    warp: [osc('sawtooth', 180, .32, .07, 1400), osc('sine', 90, .4, .5, 40, .1), noise(.3, .2, 600, 4000, 'bandpass')],
    synth: [220, 277, 330].map((f, i) => osc('sawtooth', f, .6, .045, 0, i * .05)).concat(osc('square', 110, .6, .05)),
    laser: [osc('square', 1900, .2, .06, 260), osc('sine', 2600, .12, .05, 700)],
    zap: { prio: 2, layers: [noise(.12, .4, 6000, 300, 'highpass'), osc('square', 140, .2, .15, 45), osc('sawtooth', 3200, .08, .04, 600)] },
    drone: [osc('sawtooth', 55, 1, .11, 49), osc('square', 82, 1, .04, 78), noise(.9, .12, 300, 120)],
    glitch: [620, 940, 310, 780, 450].map((f, i) => osc('square', f, .05, .05, 0, i * .05)).concat(noise(.35, .25, 2000, 200)),
    rail: { prio: 2, layers: [osc('sawtooth', 3000, .25, .06, 180), noise(.9, .5, 3000, 60), osc('sine', 70, .8, .45, 26)] },
    chime: [659, 880, 1175, 1568].map((f, i) => osc('sine', f, .55, .08, 0, i * .06)).concat(osc('triangle', 2349, .4, .03, 0, .3))
  };
})(window);
