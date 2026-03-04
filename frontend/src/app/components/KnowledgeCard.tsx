"use client";

import Link from "next/link";

export interface KnowledgeItem {
  id: number;
  title: string;
  raw_content: string;
  summary: string | null;
  category: string | null;
  tags: string[];
  difficulty: string | null;
  importance_score: number | null;
  platform: string;
  source_group: string | null;
  content_type: string | null;
  created_at: string;
  updated_at: string;
}

const platformColors: Record<string, string> = {
  NOTES: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  KAKAO: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  OTHER: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};

const difficultyColors: Record<string, string> = {
  beginner: "text-green-600 dark:text-green-400",
  intermediate: "text-blue-600 dark:text-blue-400",
  advanced: "text-orange-600 dark:text-orange-400",
  expert: "text-red-600 dark:text-red-400",
};

export default function KnowledgeCard({ item }: { item: KnowledgeItem }) {
  const importance = item.importance_score ?? 0;

  return (
    <Link href={`/item/${item.id}`}>
      <div className="card space-y-3 transition-transform active:scale-[0.98]">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold leading-snug line-clamp-2">
            {item.title}
          </h3>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
              platformColors[item.platform] || platformColors.OTHER
            }`}
          >
            {item.platform}
          </span>
        </div>

        {/* Summary */}
        {item.summary && (
          <p className="text-xs leading-relaxed text-gray-500 dark:text-gray-400 line-clamp-3">
            {item.summary}
          </p>
        )}

        {/* Tags */}
        {item.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {item.tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-vault-50 px-2 py-0.5 text-[10px] font-medium text-vault-700 dark:bg-vault-900/30 dark:text-vault-300"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between text-[10px] text-gray-400 dark:text-gray-500">
          <div className="flex items-center gap-2">
            {item.category && (
              <span className="rounded bg-gray-100 px-1.5 py-0.5 dark:bg-gray-800">
                {item.category}
              </span>
            )}
            {item.difficulty && (
              <span className={difficultyColors[item.difficulty] || ""}>
                {item.difficulty}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <div
                className="h-1.5 rounded-full bg-vault-500"
                style={{ width: `${importance * 40}px` }}
              />
              <span>{Math.round(importance * 100)}%</span>
            </div>
            <span>
              {new Date(item.created_at).toLocaleDateString("ko-KR", {
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
