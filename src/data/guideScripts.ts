import { GuideScript } from '../types/guide';

export const guideScripts: GuideScript[] = [
  {
    id: "mirror-1",
    world: "mirror",
    level: 1,
    sequences: {
      "story:end": [
        { id: "hi", text: "Hey, I'm Photon Buddy ✨! I'll help you guide the beam." },
        { id: "rule", text: "Rule of reflection: angle in equals angle out. Rotate the mirror to steer!" },
        { id: "hint", text: "Try placing the mirror so the beam can bounce toward the glowing receiver." }
      ],
      "element:placed": [
        { id: "placed1", text: "Nice placement! Small rotations make big direction changes—go gentle." }
      ],
      "beam:miss": [
        { id: "miss1", text: "Close! If the beam leaves too high, rotate the mirror a little clockwise." }
      ],
      "beam:hit": [
        { id: "hit1", text: "Bullseye! See? θᵢ = θᵣ did the trick ✅" }
      ],
      "level:win": [
        { id: "win1", text: "Mission restored! Want a pro tip? Solar panels use the same idea to catch more light." }
      ]
    }
  },
  {
    id: "mirror-2",
    world: "mirror",
    level: 2,
    sequences: {
      "story:end": [
        { id: "hi2", text: "Welcome back! This time the target might move—stay sharp! 🎯" },
        { id: "tip", text: "Remember: the angle you see is the angle you get. Watch where the beam goes!" }
      ],
      "beam:hit": [
        { id: "hit2", text: "Perfect timing! You're getting the hang of this! ⚡" }
      ],
      "level:win": [
        { id: "win2", text: "Excellent! You're mastering reflection like a pro! 🌟" }
      ]
    }
  },
  {
    id: "refraction-1",
    world: "refraction",
    level: 1,
    sequences: {
      "story:end": [
        { id: "hi3", text: "Hey! Now we're bending light through materials. This is refraction! 🌊" },
        { id: "rule2", text: "Light bends when it enters different materials. Lenses use this to focus beams." },
        { id: "hint2", text: "Try placing a lens between the source and target. Watch how it bends!" }
      ],
      "element:placed": [
        { id: "placed2", text: "Good! Now rotate the lens to control where the beam focuses." }
      ],
      "beam:hit": [
        { id: "hit3", text: "Nice focus! Lenses bend light to create sharp points. 🔍" }
      ],
      "level:win": [
        { id: "win3", text: "Awesome! Cameras and telescopes use lenses the same way! 📷" }
      ]
    }
  },
  {
    id: "prism-1",
    world: "prism",
    level: 1,
    sequences: {
      "story:end": [
        { id: "hi4", text: "Welcome to the rainbow zone! Prisms split white light into colors! 🌈" },
        { id: "rule3", text: "Each color bends differently. Violet bends most, red bends least." },
        { id: "hint3", text: "Place the prism and watch the colors spread. Guide the right one to the target!" }
      ],
      "element:placed": [
        { id: "placed3", text: "Perfect! Now watch the colors separate. Which one do you need?" }
      ],
      "beam:hit": [
        { id: "hit4", text: "Beautiful! You've mastered dispersion! The rainbow is revealed! ✨" }
      ],
      "level:win": [
        { id: "win4", text: "Incredible! Rainbows in nature work exactly like this! 🌈" }
      ]
    }
  }
];

