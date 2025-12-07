// Meditation scripts for text-to-speech and audio generation
// Each script includes intro, main guidance, and closing

export interface MeditationScript {
  id: string;
  title: string;
  intro: string;
  segments: string[];
  closing: string;
}

export const meditationScripts: MeditationScript[] = [
  {
    id: '1',
    title: 'Morning Alignment',
    intro: 'Welcome to your Morning Alignment practice. Find a comfortable position, close your eyes, and take a deep breath.',
    segments: [
      'Begin by breathing in slowly through your nose... hold... and release through your mouth.',
      'Feel your body grounding into the earth. You are safe. You are present.',
      'Set your intention for today. What energy do you wish to embody?',
      'Visualize golden light entering through your crown, filling every cell with vitality.',
      'You are aligned. You are ready to meet this day with clarity and purpose.'
    ],
    closing: 'Gently return to your body. When ready, open your eyes. Carry this alignment with you.'
  },
  {
    id: '2',
    title: 'Breath of the Djedi',
    intro: 'Welcome to the Breath of the Djedi. This ancient breathing technique activates your inner power.',
    segments: [
      'Breathe in for four counts... hold for seven... exhale for eight.',
      'Feel the life force building within you. You are awakening dormant energy.',
      'With each breath, you become more powerful, more centered, more alive.',
      'Your breath is your anchor to the present moment and your connection to source.'
    ],
    closing: 'Return to natural breathing. Feel the power you have cultivated. You are a Djedi.'
  },
  {
    id: '3',
    title: 'Return to Center',
    intro: 'Pause. Breathe. You are returning to your center now.',
    segments: [
      'Release whatever scattered your energy. It no longer serves you.',
      'Feel your awareness gathering back into your heart space.',
      'You are whole. You are complete. You are centered.'
    ],
    closing: 'You have returned. Carry this centeredness forward.'
  }
];

export const getScript = (id: string) => meditationScripts.find(s => s.id === id);
