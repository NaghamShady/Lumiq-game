export interface ScienceFact {
  fact: string;
  category: 'reflection' | 'refraction' | 'prism' | 'general';
}

export const SCIENCE_FACTS: ScienceFact[] = [
  {
    fact: 'Did you know? Solar panels angle themselves just like your mirror to capture more sunlight!',
    category: 'reflection',
  },
  {
    fact: 'Fun fact: Mirrors in telescopes help us see stars billions of light-years away!',
    category: 'reflection',
  },
  {
    fact: 'Cool! Your eyes use reflection to see — light bounces off objects into your retina!',
    category: 'reflection',
  },
  {
    fact: 'Amazing: When light enters water, it slows down and bends — that\'s why pools look shallower than they are!',
    category: 'refraction',
  },
  {
    fact: 'Did you know? Lenses in cameras work just like the ones you used — they bend light to focus images!',
    category: 'refraction',
  },
  {
    fact: 'Cool fact: Your glasses use refraction to help you see clearly!',
    category: 'refraction',
  },
  {
    fact: 'Amazing! Rainbows happen because raindrops act like tiny prisms, splitting sunlight into colors!',
    category: 'prism',
  },
  {
    fact: 'Did you know? White light contains all colors — red, orange, yellow, green, blue, indigo, and violet!',
    category: 'prism',
  },
  {
    fact: 'Fun fact: Each color of light has its own wavelength — that\'s why they bend differently!',
    category: 'prism',
  },
  {
    fact: 'Cool! Light travels at 299,792,458 meters per second — that\'s almost 300 million meters in one second!',
    category: 'general',
  },
];

export function getRandomScienceFact(category?: 'reflection' | 'refraction' | 'prism'): ScienceFact {
  const facts = category 
    ? SCIENCE_FACTS.filter(f => f.category === category || f.category === 'general')
    : SCIENCE_FACTS;
  
  return facts[Math.floor(Math.random() * facts.length)];
}

