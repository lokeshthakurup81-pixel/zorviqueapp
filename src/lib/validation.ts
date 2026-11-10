const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const REEL_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX_REEL_BYTES = 50 * 1024 * 1024;
const ZORVIQUE_ID_PATTERN = /^ZV-[A-Z0-9]{8}$/;
const STORY_TYPES = [...AVATAR_TYPES, ...REEL_TYPES];
const MAX_STORY_BYTES = 50 * 1024 * 1024;

export const LIMITS = {
  fullName: 80,
  bio: 280,
  website: 200,
  post: 500,
  comment: 280,
  message: 1000,
  storyCaption: 200,
} as const;

export const AVATAR_ACCEPT = AVATAR_TYPES.join(',');
export const REEL_ACCEPT = REEL_TYPES.join(',');
export const STORY_ACCEPT = STORY_TYPES.join(',');

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeWebsite(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return 'Enter your email address.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address, like name@example.com.';
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

export function validateConfirmPassword(password: string, confirmation: string): string | null {
  if (confirmation !== password) return 'Passwords do not match.';
  return null;
}

export function validateUsername(value: string): string | null {
  const username = normalizeUsername(value);
  if (!username) return 'Choose a username.';
  if (!USERNAME_PATTERN.test(username)) {
    return '3 to 30 characters using letters, numbers and underscores only.';
  }
  return null;
}

export function validateFullName(value: string): string | null {
  const name = value.trim();
  if (!name) return 'Enter your full name.';
  if (name.length > LIMITS.fullName) return `Full name can be up to ${LIMITS.fullName} characters.`;
  return null;
}

export function validateBio(value: string): string | null {
  if (value.length > LIMITS.bio) return `Bio can be up to ${LIMITS.bio} characters.`;
  return null;
}

export function validateWebsite(value: string): string | null {
  const website = normalizeWebsite(value);
  if (!website) return null;
  if (website.length > LIMITS.website) return `Website can be up to ${LIMITS.website} characters.`;
  try {
    const url = new URL(website);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'Website must start with http:// or https://.';
  } catch {
    return 'Enter a valid website address, like example.com.';
  }
  return null;
}

export function validatePostBody(value: string): string | null {
  const body = value.trim();
  if (!body) return 'Write something before posting.';
  if (body.length > LIMITS.post) return `Posts can be up to ${LIMITS.post} characters.`;
  return null;
}

export function validateComment(value: string): string | null {
  const body = value.trim();
  if (!body) return 'Write a comment before sending.';
  if (body.length > LIMITS.comment) return `Comments can be up to ${LIMITS.comment} characters.`;
  return null;
}

export function validateAvatarFile(file: File): string | null {
  if (!AVATAR_TYPES.includes(file.type)) return 'Upload a JPG, PNG, WebP or GIF image.';
  if (file.size > MAX_AVATAR_BYTES) return 'Profile photos must be 2 MB or smaller.';
  return null;
}

export function validateReelFile(file: File): string | null {
  if (!REEL_TYPES.includes(file.type)) return 'Upload an MP4, WebM or MOV video.';
  if (file.size > MAX_REEL_BYTES) return 'Reels must be 50 MB or smaller.';
  return null;
}

export function validateStoryFile(file: File): string | null {
  if (!STORY_TYPES.includes(file.type)) return 'Upload a photo (JPG, PNG, WebP or GIF) or a video (MP4, WebM or MOV).';
  if (file.size > MAX_STORY_BYTES) return 'Stories must be 50 MB or smaller.';
  return null;
}

export function storyMediaType(file: File): 'image' | 'video' {
  return file.type.startsWith('video/') ? 'video' : 'image';
}

export function validateStoryCaption(value: string): string | null {
  if (value.trim().length > LIMITS.storyCaption) return `Captions can be up to ${LIMITS.storyCaption} characters.`;
  return null;
}

export function validateSearchTerm(value: string): string | null {
  const term = value.trim();
  if (!term) return 'Type a username or ZORVIQUE ID to search.';
  if (!USERNAME_PATTERN.test(term.toLowerCase()) && !ZORVIQUE_ID_PATTERN.test(term.toUpperCase())) {
    return 'Search by exact username (letters, numbers, underscores) or ZORVIQUE ID like ZV-7F3A9C21.';
  }
  return null;
}
