"use client";

interface FilterBarProps {
  platform: string;
  category: string;
  sourceGroup: string;
  sort: string;
  keyword: string;
  categories: string[];
  sourceGroups: string[];
  onFilter: (key: string, value: string) => void;
}

export default function FilterBar({
  platform,
  category,
  sourceGroup,
  sort,
  keyword,
  categories,
  sourceGroups,
  onFilter,
}: FilterBarProps) {
  return (
    <div className="space-y-3">
      {/* Keyword search */}
      <input
        type="text"
        placeholder="Search keywords..."
        value={keyword}
        onChange={(e) => onFilter("keyword", e.target.value)}
        className="input-field"
      />

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        {/* Platform */}
        <select
          value={platform}
          onChange={(e) => onFilter("platform", e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-900"
        >
          <option value="">All Platforms</option>
          <option value="NOTES">Notes</option>
          <option value="KAKAO">KakaoTalk</option>
          <option value="OTHER">Other</option>
        </select>

        {/* Category */}
        <select
          value={category}
          onChange={(e) => onFilter("category", e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-900"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {/* Source Group */}
        <select
          value={sourceGroup}
          onChange={(e) => onFilter("sourceGroup", e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-900"
        >
          <option value="">All Sources</option>
          {sourceGroups.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {/* Sort */}
        <select
          value={sort}
          onChange={(e) => onFilter("sort", e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-900"
        >
          <option value="latest">Latest</option>
          <option value="importance">Importance</option>
        </select>
      </div>
    </div>
  );
}
