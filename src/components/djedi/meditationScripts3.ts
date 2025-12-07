// Additional meditation scripts - Part 3 (Rituals 7-9)

import { MeditationScript } from './meditationScripts';

export const meditationScripts3: MeditationScript[] = [
  {
    id: '7',
    title: 'Evening Release Ritual',
    intro: 'Welcome to the Evening Release. Let go of the day and prepare for restorative rest.',
    segments: [
      'Lie down comfortably. Close your eyes. Take three deep breaths.',
      'Scan your body from head to toe. Notice any tension you are holding.',
      'With each exhale, release the stress of the day. Let it flow out of you.',
      'Forgive yourself for anything left undone. Tomorrow is a new beginning.',
      'Visualize the events of today dissolving like mist in morning sun.',
      'Your mind is clear. Your body is relaxed. Your spirit is at peace.'
    ],
    closing: 'Drift into peaceful sleep. You are safe. You are loved. Rest well.'
  },
  {
    id: '8',
    title: 'Heart Coherence Meditation',
    intro: 'Welcome to Heart Coherence. We will align your heart rhythm with universal love.',
    segments: [
      'Place your hand on your heart. Feel its steady rhythm.',
      'Breathe in for five counts... exhale for five counts. Match your breath to your heartbeat.',
      'Recall a moment of pure love or gratitude. Let that feeling expand.',
      'Your heart is now broadcasting coherent waves of love into the field.',
      'You are connected to all beings through this frequency of love.',
      'Feel the universe responding to your heart signal.'
    ],
    closing: 'Carry this heart coherence with you. You are love. Open your eyes.'
  },
  {
    id: '9',
    title: 'Ancestral Protection Call',
    intro: 'Welcome to the Ancestral Protection Call. Invoke the wisdom of your lineage.',
    segments: [
      'Close your eyes and feel the presence of those who came before you.',
      'Call upon your ancestors of light, those who wish you well.',
      'Speak: I call upon my ancestors of highest wisdom and purest love.',
      'Feel them gathering around you. They have been waiting for this invitation.',
      'Ask for their protection, guidance, and blessings.',
      'Receive their gifts. Their strength flows through your blood.',
      'You are never alone. You carry the power of generations within you.'
    ],
    closing: 'Thank your ancestors. Their protection surrounds you always. Open your eyes.'
  }
];

// Combined export of all scripts
export const getAllScripts = async () => {
  const { meditationScripts } = await import('./meditationScripts');
  const { meditationScripts2 } = await import('./meditationScripts2');
  return [...meditationScripts, ...meditationScripts2, ...meditationScripts3];
};
