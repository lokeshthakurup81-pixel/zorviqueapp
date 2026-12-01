import type { Profile } from '@/lib/types';

export const GUEST_ID = '00000000-0000-0000-0000-000000000000';

export const GUEST_PROFILE: Profile = {
  id: GUEST_ID,
  username: '',
  zorvique_id: '',
  full_name: '',
  bio: '',
  website: '',
  avatar_url: null,
  is_verified: false,
  created_at: '',
  notify_follows: false,
  notify_likes: false,
  notify_comments: false,
};

export function isGuestId(id: string): boolean {
  return id === GUEST_ID;
}
