import { GuideScript } from './stepTypes';

export const GUIDE_SCRIPTS: Record<string, GuideScript> = {
  'reflection-1': {
    startId: 'intro1',
    steps: [
      {
        id: 'intro1',
        type: 'say',
        text: "Hey! I'm Photon Buddy ✨\nSee that Crystal Bat? It feeds on light. If it absorbs too much, this planet goes dark. We need to bounce the beam into it!",
      },
      {
        id: 'rule1',
        type: 'say',
        text: 'Quick idea 💡: **Angle in = Angle out.**\nRotate the mirror and the beam pivots the same amount on the other side.',
      },
      {
        id: 'predictQ',
        type: 'ask',
        text: 'Before we try… think! If you turn the mirror **clockwise**, will the reflected beam go **up** or **down**?',
        options: [
          { id: 'opt_up', label: 'Up ⬆️', correct: true, onCorrect: 'predictYes' },
          { id: 'opt_down', label: 'Down ⬇️', correct: false, onWrong: 'predictNo' },
        ],
      },
      {
        id: 'predictNo',
        type: 'hint',
        text: 'Close! Imagine a ball bouncing: tilt the wall clockwise → the bounce tilts **up**. Try again!',
      },
      {
        id: 'predictYes',
        type: 'say',
        text: 'Perfect thinking 🧠⭐ That\'s the reflection rule in action.',
      },
      {
        id: 'doTask',
        type: 'say',
        text: 'Your turn: **Drag a mirror** into the path and **rotate** it so the beam reflects into the Crystal Bat. We won\'t fight with force — we\'ll fight with reflection!',
      },
      {
        id: 'wait1',
        type: 'waitForEvent',
        event: 'beam_hit',
      },
      {
        id: 'hitPraise',
        type: 'say',
        text: 'YES!!! Direct hit! ✨ That bat\'s crystals couldn\'t handle perfect reflection! The galaxy just got a little brighter.',
      },
      {
        id: 'speedNote',
        type: 'say',
        text: 'Heads-up: the **faster** you solve, the **more points** you earn. Watch for the ⚡ Speed Boost popup!',
      },
      {
        id: 'gotoEnd',
        type: 'goto',
        next: 'end',
      },
      {
        id: 'missRoute',
        type: 'waitForEvent',
        event: 'beam_miss',
      },
      {
        id: 'nudge',
        type: 'hint',
        text: "Ooh — close! The beam bounced a bit too low.\nTry rotating the mirror slightly counter-clockwise. Remember: Angle in = Angle out.",
      },
      {
        id: 'gotoTry',
        type: 'goto',
        next: 'doTask',
      },
    ],
  },
};

