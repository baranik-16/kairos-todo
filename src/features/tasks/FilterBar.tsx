import { Hash, X } from 'lucide-react';
import { Icon } from '@/components/Icon';
import { Pill } from '@/components/Pill';
import type { FilterTab } from '@/features/tasks/types';

export interface FilterBarProps {
  activeTab: FilterTab;
  onSelectTab: (tab: FilterTab) => void;
  counts: Record<FilterTab, number>;
  tags: string[];
  activeTag: string | null;
  onSelectTag: (tag: string | null) => void;
}

const TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'done', label: 'Done' },
];

export function FilterBar({
  activeTab,
  onSelectTab,
  counts,
  tags,
  activeTag,
  onSelectTag,
}: FilterBarProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
      {/* Primary 4 filter pills (Hick's Law) */}
      <div
        role="tablist"
        aria-label="Filter tasks"
        className="flex items-center gap-1.5 overflow-x-auto pb-0.5 thin-scroll"
      >
        {TABS.map((tab) => (
          <Pill
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            active={activeTab === tab.id}
            indicatorLayoutId="kairos-filter-pill"
            count={counts[tab.id]}
            onClick={() => onSelectTab(tab.id)}
          >
            {tab.label}
          </Pill>
        ))}
      </div>

      {/* Optional tag filter pills */}
      {tags.length > 0 && (
        <div
          aria-label="Filter by tag"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5 thin-scroll"
        >
          {tags.map((tag) => {
            const isSelected = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectTag(isSelected ? null : tag)}
                className={
                  isSelected
                    ? 'inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-full text-[var(--text-xs)] font-medium bg-[var(--heat-now-bg)] text-[var(--heat-now-fg)] border border-[oklch(from_var(--heat-now)_l_c_h/0.35)] cursor-pointer transition-colors whitespace-nowrap'
                    : 'inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-full text-[var(--text-xs)] font-medium bg-[var(--surface)] text-[var(--fg-secondary)] border border-[var(--border)] hover:border-[var(--border-hover)] hover:text-[var(--fg)] cursor-pointer transition-colors whitespace-nowrap'
                }
              >
                <Icon icon={isSelected ? X : Hash} size={16} />
                <span>{tag}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
