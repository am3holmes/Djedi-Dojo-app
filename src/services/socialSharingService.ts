// Social Sharing Service for Djedi Dojo

export interface ShareData {
  title: string;
  text: string;
  url?: string;
  hashtags?: string[];
}

export interface ShareStats {
  totalRituals: number;
  totalMinutes: number;
  currentStreak: number;
  longestStreak: number;
  favoriteRitual?: string;
}

const APP_URL = window.location.origin;
const DEFAULT_HASHTAGS = ['DjediDojo', 'Meditation', 'Mindfulness', 'SpiritualPractice'];

export const generateShareText = (type: 'achievement' | 'streak' | 'ritual' | 'completion', data: Partial<ShareStats & { ritualName?: string }>): string => {
  switch (type) {
    case 'achievement':
      return `I've completed ${data.totalRituals} rituals and practiced for ${data.totalMinutes} minutes on Djedi Dojo! Join me on this journey of inner transformation.`;
    case 'streak':
      return `${data.currentStreak} day streak on Djedi Dojo! Consistency is the key to transformation. My longest streak: ${data.longestStreak} days.`;
    case 'ritual':
      return `Loving the "${data.ritualName}" ritual on Djedi Dojo. A powerful practice for inner alignment and presence.`;
    case 'completion':
      return `Just completed the "${data.ritualName}" ritual on Djedi Dojo. Taking time for inner work is always worth it.`;
    default:
      return 'Join me on Djedi Dojo for powerful meditation and coherence rituals.';
  }
};

export const shareToTwitter = (data: ShareData): void => {
  const hashtags = data.hashtags?.join(',') || DEFAULT_HASHTAGS.join(',');
  const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(data.text)}&hashtags=${hashtags}&url=${encodeURIComponent(data.url || APP_URL)}`;
  window.open(url, '_blank', 'width=550,height=420');
};

export const shareToFacebook = (data: ShareData): void => {
  const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(data.url || APP_URL)}&quote=${encodeURIComponent(data.text)}`;
  window.open(url, '_blank', 'width=550,height=420');
};

export const shareToLinkedIn = (data: ShareData): void => {
  const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(data.url || APP_URL)}`;
  window.open(url, '_blank', 'width=550,height=420');
};

export const shareToWhatsApp = (data: ShareData): void => {
  const text = `${data.text}\n\n${data.url || APP_URL}`;
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank');
};

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  }
};

export const canUseNativeShare = (): boolean => !!navigator.share;

export const nativeShare = async (data: ShareData): Promise<boolean> => {
  if (!navigator.share) return false;
  try {
    await navigator.share({ title: data.title, text: data.text, url: data.url || APP_URL });
    return true;
  } catch { return false; }
};
