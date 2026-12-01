export type Profile = {
  id: string;
  username: string;
  zorvique_id: string;
  full_name: string;
  bio: string;
  website: string;
  avatar_url: string | null;
  is_verified: boolean;
  created_at: string;
  notify_follows: boolean;
  notify_likes: boolean;
  notify_comments: boolean;
};

export type PublicProfile = Omit<Profile, 'notify_follows' | 'notify_likes' | 'notify_comments'>;

export type PostAuthor = Pick<Profile, 'id' | 'username' | 'full_name' | 'avatar_url'>;

export type Post = {
  id: string;
  body: string;
  video_url: string | null;
  view_count: number;
  created_at: string;
  user_id: string;
  author: PostAuthor | null;
  likes: { user_id: string }[];
  comments: { id: string }[];
};

export type StoryMediaType = 'image' | 'video';

export type Story = {
  id: string;
  user_id: string;
  media_url: string;
  media_type: StoryMediaType;
  caption: string;
  created_at: string;
  expires_at: string;
  author: PostAuthor | null;
};

export type StoryGroup = {
  authorId: string;
  author: PostAuthor;
  stories: Story[];
};

export type Comment = {
  id: string;
  body: string;
  created_at: string;
  user_id: string;
  author: PostAuthor | null;
};

export type NotificationType = 'follow' | 'like' | 'comment';

export type AppNotification = {
  id: string;
  type: NotificationType;
  is_read: boolean;
  created_at: string;
  post_id: string | null;
  actor: PostAuthor | null;
};

export type ProfileSummary = Pick<Profile, 'id' | 'username' | 'full_name' | 'avatar_url' | 'zorvique_id'>;

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export type ConversationSummary = {
  id: string;
  other: ProfileSummary;
  lastMessage: Message | null;
  unread: boolean;
};

export type SocialCounts = {
  posts: number;
  followers: number;
  following: number;
};
