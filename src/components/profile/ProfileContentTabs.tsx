import { ChevronDown, Grid3x3, Repeat2, SquarePlay, SquareUser, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import ProfileGrid from '@/components/profile/ProfileGrid';
import type { ProfileGridTab } from '@/lib/api/profileGrid';

type TabDefinition = {
  id: ProfileGridTab;
  label: string;
  Icon: LucideIcon;
  withChevron?: boolean;
};

const TABS: TabDefinition[] = [
  { id: 'posts', label: 'Posts', Icon: Grid3x3 },
  { id: 'reels', label: 'Reels', Icon: SquarePlay, withChevron: true },
  { id: 'reposts', label: 'Reposts', Icon: Repeat2 },
  { id: 'tagged', label: 'Tagged', Icon: SquareUser },
];

type ProfileContentTabsProps = {
  profileId: string;
  viewerId: string;
  onPostDeleted: () => void;
};

export default function ProfileContentTabs({ profileId, viewerId, onPostDeleted }: ProfileContentTabsProps) {
  const [activeTab, setActiveTab] = useState<ProfileGridTab>('posts');
  const activeIndex = TABS.findIndex((tab) => tab.id === activeTab);

  return (
    <section className="-mx-4 border-t border-white/10 sm:mx-0">
      <div role="tablist" aria-label="Profile content" className="relative grid grid-cols-4">
        {TABS.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`profile-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`profile-panel-${tab.id}`}
              aria-label={tab.label}
              onClick={() => setActiveTab(tab.id)}
              className={`flex h-12 items-center justify-center transition-colors duration-300 ${
                selected ? 'text-white' : 'text-ink-500 hover:text-ink-300'
              }`}
            >
              <span className="flex items-center">
                <tab.Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden />
                {tab.withChevron && <ChevronDown className="-ml-0.5 h-3 w-3" strokeWidth={2} aria-hidden />}
              </span>
            </button>
          );
        })}
        <span
          aria-hidden
          className="absolute bottom-0 left-0 h-0.5 w-1/4 bg-white transition-transform duration-300 ease-out"
          style={{ transform: `translateX(${activeIndex * 100}%)` }}
        />
      </div>

      <div
        role="tabpanel"
        id={`profile-panel-${activeTab}`}
        aria-labelledby={`profile-tab-${activeTab}`}
        className="mt-px"
      >
        <ProfileGrid
          key={activeTab}
          tab={activeTab}
          profileId={profileId}
          viewerId={viewerId}
          onPostDeleted={onPostDeleted}
        />
      </div>
    </section>
  );
}
