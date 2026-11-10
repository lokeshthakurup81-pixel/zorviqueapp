import { useAsyncData } from '@/lib/useAsyncData';
import { fetchIsFollowing, fetchProfileByUsername, fetchSocialCounts } from '@/lib/api/profiles';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import LoadingScreen from '@/components/LoadingScreen';
import ProfileContentTabs from '@/components/profile/ProfileContentTabs';
import ProfileHeader from '@/components/profile/ProfileHeader';
import { isGuestId } from '@/lib/guest';
import type { PublicProfile, SocialCounts, Profile } from '@/lib/types';

type ProfilePageData = {
  profile: PublicProfile;
  counts: SocialCounts;
  isFollowing: boolean;
};

async function loadProfilePage(username: string, viewerId: string): Promise<ProfilePageData | null> {
  const profile = await fetchProfileByUsername(username);
  if (!profile) return null;

  const isOwn = profile.id === viewerId;
  const guest = isGuestId(viewerId);
  const [counts, isFollowing] = await Promise.all([
    fetchSocialCounts(profile.id),
    isOwn || guest ? Promise.resolve(false) : fetchIsFollowing(viewerId, profile.id),
  ]);
  return { profile, counts, isFollowing };
}

type PublicProfilePageProps = {
  username: string;
  viewer: Profile;
};

export default function PublicProfilePage({ username, viewer }: PublicProfilePageProps) {
  const key = `profile:${username.toLowerCase()}:${viewer.id}`;
  const page = useAsyncData(key, () => loadProfilePage(username, viewer.id));

  if (page.loading && !page.data) return <LoadingScreen label="Loading profile" />;

  if (page.error) {
    return (
      <div className="space-y-4">
        <Alert>{page.error}</Alert>
        <Button variant="secondary" onClick={page.reload}>
          Try again
        </Button>
      </div>
    );
  }

  if (!page.data) {
    return (
      <div className="card p-10 text-center animate-fade-up">
        <p className="text-lg font-semibold text-white">No one here by that name</p>
        <p className="mt-2 text-sm text-ink-300">We could not find a profile for @{username.toLowerCase()}.</p>
      </div>
    );
  }

  const { profile, counts, isFollowing } = page.data;

  function applyFollow(next: boolean) {
    page.setData((prev) =>
      prev
        ? {
            ...prev,
            isFollowing: next,
            counts: { ...prev.counts, followers: Math.max(0, prev.counts.followers + (next ? 1 : -1)) },
          }
        : prev
    );
  }

  function applyPostDeleted() {
    page.setData((prev) =>
      prev ? { ...prev, counts: { ...prev.counts, posts: Math.max(0, prev.counts.posts - 1) } } : prev
    );
  }

  return (
    <div className="space-y-6">
      <ProfileHeader
        profile={profile}
        counts={counts}
        viewerId={viewer.id}
        isFollowing={isFollowing}
        onFollowChange={applyFollow}
      />

      <ProfileContentTabs profileId={profile.id} viewerId={viewer.id} onPostDeleted={applyPostDeleted} />
    </div>
  );
}
