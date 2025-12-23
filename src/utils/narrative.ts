/**
 * Narrative Framework for LUMIQ
 * Adds story context to levels without changing physics
 */

export interface StoryDialogue {
  id: string;
  character: string;
  characterAvatar: string;
  characterColor: string;
  text: string;
  showAt: 'before' | 'after' | 'hint' | 'failure';
  condition?: (levelId: number, result?: any) => boolean;
}

export interface LevelStory {
  levelId: number;
  chapter: number;
  character: string;
  introDialogue: string;
  outroDialogue: string;
  hintDialogue?: string;
  failureDialogue?: string;
  context: string; // Why this level matters in the story
}

// Character definitions
export const STORY_CHARACTERS = {
  luna: {
    name: 'Dr. Luna',
    title: 'Mirror Specialist',
    avatar: '🌙',
    color: '#00FFFF',
    description: 'Expert in reflection and mirror physics',
  },
  ray: {
    name: 'Prof. Ray',
    title: 'Lens Expert',
    avatar: '☀️',
    color: '#B26CFF',
    description: 'Master of refraction and lens systems',
  },
  spectrum: {
    name: 'Dr. Spectrum',
    title: 'Prism Master',
    avatar: '🌈',
    color: '#FF66CC',
    description: 'Specialist in dispersion and color separation',
  },
  guardian: {
    name: 'Light Guardian',
    title: 'Final Challenge',
    avatar: '✨',
    color: '#FFD700',
    description: 'The ultimate test of optical mastery',
  },
};

// Story context for each level
export const LEVEL_STORIES: LevelStory[] = [
  // ========== CHAPTER 1: MIRROR LAB ==========
  {
    levelId: 1,
    chapter: 1,
    character: 'luna',
    introDialogue: "Welcome, young scientist! 🌙\n\nThe city's light grid has malfunctioned, and we need your help! The power system relies on precise light redirection using mirrors.\n\nYour first mission: redirect this beam to the target. Remember the law of reflection - the angle of incidence equals the angle of reflection!\n\nGood luck!",
    outroDialogue: "Incredible work! ✨\n\nYou've successfully restored power to the first sector. The city's lights are coming back online!\n\nYou're becoming a true master of reflection. Ready for the next challenge?",
    hintDialogue: "Here's a hint: Position the mirror so it's halfway between the light source and target. The angle should make the beam bounce perfectly!",
    failureDialogue: "Don't give up! 💪\n\nReflection takes practice. Try visualizing the path - where should the beam bounce? Adjust the mirror angle and try again!",
    context: "The Mirror Lab's power system relies on precise light redirection. Without it, the entire facility goes dark.",
  },
  {
    levelId: 2,
    chapter: 1,
    character: 'luna',
    introDialogue: "Excellent progress! 🎯\n\nNow we need to redirect light through multiple mirrors. This is trickier - you'll need to think about the path carefully.\n\nPlan your route: where should the first mirror send the beam? Then where should the second mirror redirect it?\n\nLet's restore more power!",
    outroDialogue: "Amazing! You're becoming a reflection master! 🌟\n\nThe light grid is now 50% restored! The city is starting to glow again.\n\nYour understanding of multi-bounce reflection is growing. Keep it up!",
    hintDialogue: "Plan your path backwards from the target. Where should the last mirror be? Then work backwards to find where the first mirror should go.",
    failureDialogue: "Multiple reflections require careful planning. Try visualizing the path step by step. Draw it mentally before placing mirrors!",
    context: "The advanced mirror network requires precise multi-bounce configurations to route light through the city.",
  },
  {
    levelId: 3,
    chapter: 1,
    character: 'luna',
    introDialogue: "Final challenge in the Mirror Lab! 🏆\n\nThis corridor requires a perfect 45-degree reflection. It's the most critical alignment - get this right and the entire facility will have full power!\n\nCan you restore complete power to the Mirror Lab?",
    outroDialogue: "INCREDIBLE! The Mirror Lab is fully operational! 🎉\n\nYou've earned the title of Reflection Master! The entire facility is glowing with restored power.\n\nYou're ready to move on to even greater challenges. Well done!",
    hintDialogue: "45-degree angles are special - they create perfect right-angle paths. Think about where the mirror should be to create a 90-degree turn.",
    failureDialogue: "Almost there! Check your angle calculations carefully. 45 degrees is the key to this challenge!",
    context: "The final mirror alignment will restore complete power to the facility and unlock the next world.",
  },
  
  // ========== CHAPTER 2: REFRACTION BAY ==========
  {
    levelId: 4,
    chapter: 2,
    character: 'ray',
    introDialogue: "Hello! I'm Prof. Ray! ☀️\n\nWelcome to Refraction Bay! Here, light doesn't just bounce - it bends! When light enters glass, it slows down and changes direction. This is called refraction.\n\nYour mission: use a lens to bend the light to the target. This is Snell's Law in action!\n\nLet's see what you can do!",
    outroDialogue: "Wonderful! You've discovered how light bends through materials! 🌊\n\nThis is Snell's Law in action - one of the most important principles in optics!\n\nYou're learning that light behaves differently in different materials. Keep exploring!",
    hintDialogue: "Light bends toward the normal when entering glass. Adjust the lens position and angle carefully. The beam should curve toward the target!",
    failureDialogue: "Refraction is tricky! Remember: light bends when it enters a different material. Try adjusting the lens angle - even small changes matter!",
    context: "The Refraction Bay's optical systems need precise lens alignment to function. Without proper refraction, the entire system fails.",
  },
  {
    levelId: 5,
    chapter: 2,
    character: 'ray',
    introDialogue: "Now for a real challenge! 🎓\n\nYou need to control the bend precisely. Different materials bend light differently - that's the refractive index!\n\nHigher refractive index = more bending. Lower = less bending.\n\nCan you master the art of controlling light's path?",
    outroDialogue: "Outstanding! You're mastering the art of controlling light's path through materials! 💎\n\nUnderstanding refractive index is key to advanced optics. You're becoming a true refraction expert!\n\nReady for even more complex challenges?",
    hintDialogue: "Try adjusting the refractive index slider. Higher values (like 1.5-1.7) bend light more. Lower values (like 1.0-1.3) bend less. Find the sweet spot!",
    failureDialogue: "Precision is key! Small adjustments to the refractive index can make a big difference. Experiment with different values and see how the beam changes!",
    context: "The advanced lens systems require understanding of material properties. Master this to unlock the next level!",
  },
  {
    levelId: 6,
    chapter: 2,
    character: 'ray',
    introDialogue: "Advanced Refraction Challenge! 🚀\n\nThis level combines everything you've learned. You'll need to use multiple lenses and understand how light bends through complex systems.\n\nThink about the path: where does light enter? Where does it exit? How does it bend?\n\nThis is your final test in Refraction Bay!",
    outroDialogue: "SPECTACULAR! You've mastered Refraction Bay! 🌈\n\nYou understand how light bends, how materials affect it, and how to control its path.\n\nYou're ready to explore the most beautiful aspect of light - its colors! Welcome to Prism Garden!",
    hintDialogue: "Plan the path through each lens. Light bends at each surface - entry and exit. Think about where you want the final beam to go!",
    failureDialogue: "Complex systems take practice! Break it down: focus on one lens at a time. Get the first one right, then the second!",
    context: "Mastering complex refraction systems unlocks the secrets of color and dispersion.",
  },
  {
    levelId: 7,
    chapter: 2,
    character: 'ray',
    introDialogue: "Lens Focus Challenge! 🔍\n\nNow you'll learn about focal points - the special point where parallel light rays converge after passing through a lens.\n\nYour mission: position the lens so the light focuses perfectly on the target. This requires understanding how lenses bend light!\n\nMaster this and you'll understand how cameras and telescopes work!",
    outroDialogue: "EXCELLENT! You understand focal points! 📸\n\nYou've learned how lenses can focus light - this is how cameras capture images and telescopes see distant stars!\n\nUnderstanding focus is crucial for advanced optics. Great progress!",
    hintDialogue: "The focal point is where parallel rays converge. Position your lens so the light source is at the right distance to focus on the target!",
    failureDialogue: "Focal points take practice! Try moving the lens closer or farther from the source. The distance matters for focusing!",
    context: "Understanding focal points is essential for mastering lens systems.",
  },
  {
    levelId: 8,
    chapter: 2,
    character: 'ray',
    introDialogue: "Optical System Mastery! 🎯\n\nThis is a complex challenge combining multiple optical principles. You'll need to use lenses, understand refraction, and control light's path precisely.\n\nThink about the entire system: where does light start? Where should it end? How does it get there?\n\nThis tests everything you've learned about refraction!",
    outroDialogue: "OUTSTANDING! You've mastered complex optical systems! 🌟\n\nYou can now design and control multi-element optical systems. This is real-world optics!\n\nYou're ready to explore the beautiful world of color and dispersion. Amazing work!",
    hintDialogue: "Break it down: focus on one element at a time. Get the first lens right, then adjust the second. Think about the complete path!",
    failureDialogue: "Complex systems are challenging! Don't give up. Work step by step - get each element right, then combine them!",
    context: "Mastering complex optical systems prepares you for advanced challenges.",
  },
  
  // ========== CHAPTER 3: PRISM GARDEN ==========
  {
    levelId: 9,
    chapter: 3,
    character: 'spectrum',
    introDialogue: "Welcome to Prism Garden! 🌈\n\nI'm Dr. Spectrum! Here's something amazing - white light isn't actually white! It's made of ALL colors. Red, orange, yellow, green, blue, violet!\n\nA prism can split white light apart, revealing the rainbow hidden inside.\n\nYour mission: use a prism to separate the colors and direct them to the targets!\n\nLet's create some rainbows!",
    outroDialogue: "MAGNIFICENT! You've seen the true nature of light! ✨\n\nYou've discovered that white light is actually a rainbow waiting to be revealed. This is called dispersion!\n\nDifferent colors bend differently - that's why we see the beautiful spectrum. You're becoming a color master!",
    hintDialogue: "Rotate the prism to change how much the colors separate. Different angles create different dispersions! Try rotating it and watch the rainbow spread!",
    failureDialogue: "Dispersion takes practice! Try different prism angles to see how colors spread. The wider the angle, the more separation you'll see!",
    context: "The Prism Garden's rainbow display requires perfect color separation. Master this to unlock the secrets of light's true nature.",
  },
  {
    levelId: 10,
    chapter: 3,
    character: 'spectrum',
    introDialogue: "Spectrum Master Challenge! 🎨\n\nNow you need to control the full spectrum! Each color (red, green, blue) bends at a different angle.\n\nYour mission: separate and direct specific colors to their targets. This requires precision!\n\nCan you become a true Spectrum Master?",
    outroDialogue: "INCREDIBLE! You're a Spectrum Master! 🌟\n\nYou can now control individual wavelengths and understand how light's colors work.\n\nThis knowledge is the foundation of all advanced optics. You're ready for the ultimate challenge!",
    hintDialogue: "Each color has its own path. Red bends least, blue bends most. Position your prism so each color reaches its target!",
    failureDialogue: "Color control is advanced! Remember: red bends least, blue bends most. Adjust the prism angle to spread colors correctly!",
    context: "Mastering the full spectrum unlocks the ability to control light at the most fundamental level.",
  },
  
  // ========== CHAPTER 4: COLOR LABORATORY ==========
  {
    levelId: 11,
    chapter: 4,
    character: 'spectrum',
    introDialogue: "Welcome to the Color Laboratory! 🎨\n\nHere's something magical: you can MIX colors to create new ones! Red + Green + Blue = White light!\n\nThis is additive color mixing - the way light works. Your mission: combine RGB beams to create the target color.\n\nLet's mix some light!",
    outroDialogue: "BRILLIANT! You've mastered color mixing! 🎭\n\nYou understand how red, green, and blue combine to create all the colors we see.\n\nThis is how screens and displays work - by mixing these three primary colors of light!\n\nYou're becoming a true color scientist!",
    hintDialogue: "Adjust the RGB sliders to mix colors. Red + Green = Yellow. Red + Blue = Magenta. Green + Blue = Cyan. All three = White!",
    failureDialogue: "Color mixing is fun! Experiment with the RGB sliders. See how different combinations create different colors!",
    context: "Understanding color mixing is essential for mastering the full spectrum of light.",
  },
  {
    levelId: 12,
    chapter: 4,
    character: 'spectrum',
    introDialogue: "Additive Symphony Challenge! 🎼\n\nThis is the ultimate color mixing test! You need to create precise colors by mixing RGB values.\n\nEach color has specific RGB values. Your mission: match the target color exactly!\n\nCan you create the perfect symphony of colors?",
    outroDialogue: "PERFECT! You've mastered additive color theory! 🏆\n\nYou can now create any color by mixing red, green, and blue in the right proportions.\n\nThis knowledge makes you a true master of light's colors. Incredible work!",
    hintDialogue: "Match the RGB values precisely. Small adjustments make big differences in the final color. Use the sliders carefully!",
    failureDialogue: "Precision is key! Check the RGB values - are they close to the target? Small adjustments can make all the difference!",
    context: "Mastering precise color control is the final step before the ultimate challenge.",
  },
  
  // ========== CHAPTER 5: WAVE CHAMBER ==========
  {
    levelId: 13,
    chapter: 5,
    character: 'guardian',
    introDialogue: "Welcome to the Wave Chamber! 🌊\n\nI am the Light Guardian. Here, you'll learn about wave interference - how light waves can add together or cancel each other out.\n\nThis is advanced physics! Your mission: align wave phases to create constructive interference.\n\nAre you ready for this challenge?",
    outroDialogue: "EXCEPTIONAL! You understand wave interference! ⚡\n\nYou've learned that waves can combine to create patterns - this is how holograms and advanced optics work!\n\nYou're mastering concepts that even university students find challenging. Outstanding!",
    hintDialogue: "Align the wave phases. When waves are in sync, they add together (constructive interference). When out of sync, they cancel (destructive).",
    failureDialogue: "Wave interference is complex! Try adjusting the phase. When waves align, they create stronger patterns!",
    context: "Understanding wave interference is the gateway to mastering all of optics.",
  },
  {
    levelId: 14,
    chapter: 5,
    character: 'guardian',
    introDialogue: "THE ULTIMATE CHALLENGE! 👑\n\nI am the Light Guardian, and this is your final test. You must use ALL your knowledge:\n- Reflection\n- Refraction\n- Dispersion\n- Color mixing\n- Wave interference\n\nComplete this challenge and you will be crowned the Master of Light!\n\nGood luck, young scientist!",
    outroDialogue: "LEGENDARY! You are now a MASTER OF LIGHT! 👑✨\n\nYou've conquered every challenge, mastered every concept, and proven yourself worthy.\n\nThe title of Light Guardian is yours. You understand the true nature of light and optics.\n\nCongratulations, Master!",
    hintDialogue: "This is the ultimate test. Use everything you've learned. Plan carefully, think about each element, and combine all your knowledge!",
    failureDialogue: "This is the ultimate challenge! Don't give up. Use all your knowledge - reflection, refraction, dispersion, everything! You can do this!",
    context: "The ultimate test of optical mastery. Only the most dedicated scientists can complete this challenge.",
  },
];

/**
 * Get story context for a level
 */
export function getLevelStory(levelId: number): LevelStory | null {
  return LEVEL_STORIES.find(story => story.levelId === levelId) || null;
}

/**
 * Get character info
 */
export function getCharacter(characterId: string) {
  return STORY_CHARACTERS[characterId as keyof typeof STORY_CHARACTERS] || STORY_CHARACTERS.luna;
}

/**
 * Get dialogue based on context
 */
export function getDialogue(
  levelId: number,
  context: 'intro' | 'outro' | 'hint' | 'failure',
  result?: any
): string | null {
  const story = getLevelStory(levelId);
  if (!story) return null;

  switch (context) {
    case 'intro':
      return story.introDialogue;
    case 'outro':
      return story.outroDialogue;
    case 'hint':
      return story.hintDialogue || story.introDialogue;
    case 'failure':
      return story.failureDialogue || "Keep trying! Every attempt teaches you something new.";
    default:
      return null;
  }
}

/**
 * Get story progression message
 */
export function getProgressionMessage(levelId: number, stars: number): string {
  const story = getLevelStory(levelId);
  if (!story) return '';

  if (stars === 3) {
    return `Perfect! You've mastered ${story.context.toLowerCase()}`;
  } else if (stars >= 1) {
    return `Good work! You're making progress in ${story.context.toLowerCase()}`;
  }
  return `Keep practicing! ${story.context}`;
}

/**
 * Get chapter number for a level
 */
export function getLevelChapter(levelId: number): number {
  const story = getLevelStory(levelId);
  return story?.chapter || 1;
}

/**
 * Check if this is the first level of a chapter
 */
export function isFirstLevelInChapter(levelId: number): boolean {
  const chapter = getLevelChapter(levelId);
  const firstLevelInChapter = LEVEL_STORIES.find(s => s.chapter === chapter);
  return firstLevelInChapter?.levelId === levelId;
}

