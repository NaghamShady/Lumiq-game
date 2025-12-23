export const GUIDE_LINES = {
  reflection: [
    { id: 'hi', text: "Hey! I'm Photon Buddy. I'll help you guide the beam ✨" },
    { id: 'rule', text: "Rule of reflection: angle in = angle out (θᵢ = θᵣ)." },
    { id: 'tip', text: "Tiny mirror turns → big direction change. Rotate slowly." },
    { id: 'goal', text: "Bounce the beam into the glowing receiver. You got this!" }
  ],
  refraction: [
    { id: 'hi', text: "Hey! I'm Photon Buddy. Light bends through materials! 🌊" },
    { id: 'rule', text: "Snell's Law: n₁ sin(θ₁) = n₂ sin(θ₂). Lenses bend light." },
    { id: 'tip', text: "Place the lens so the beam passes through it to focus." },
    { id: 'goal', text: "Guide the bent beam to the target. Focus carefully!" }
  ],
  prism: [
    { id: 'hi', text: "Hey! I'm Photon Buddy. Prisms split white light! 🌈" },
    { id: 'rule', text: "Each color bends differently. Violet bends most, red least." },
    { id: 'tip', text: "Watch the colors spread. Guide the right one to the target." },
    { id: 'goal', text: "Create a rainbow and hit the target. Beautiful science!" }
  ]
} as const;

export type LevelKey = keyof typeof GUIDE_LINES;

