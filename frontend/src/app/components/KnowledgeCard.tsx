"use client";

import Link from "next/link";

export interface KnowledgeItem {
  id: number;
  title: string;
  raw_content: string;
  summary: string;
  category: string;
  tags: string[];
  difficulty: string;
  importance_score: number;
  platform: string;
  source_group: string;
  content_type: string;
  created_at: string;
  updated_at: string;
}

const platformColors: Record<string, string> = {
  NOTES: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  KAKAO: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  OTHER: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};

const difficultyColors: Record<string, string> = {
  Beginner: "text-green-600 dark:text-green-400",
  Intermediate: "text-blue-600 dark:text-blue-400",
  Advanced: "text-orange-600 dark:text-orange-400",
  // legacy lowercase support
  beginner: "text-green-600 dark:text-green-400",
  intermediate: "text-blue-600 dark:text-blue-400",
  advanced: "text-orange-600 dark:text-orange-400",
};

const scoreLabels: Record<number, { text: string; color: string }> = {
  1: { text: "Low", color: "text-gray-400" },
  2: { text: "Minor", color: "text-blue-400" },
  3: { text: "Medium", color: "text-yellow-500" },
  4: { text: "High", color: "text-orange-500" },
  5: { text: "Critical", color: "text-red-500" },
};

export default function KnowledgeCard({ item }: { item: KnowledgeItem }) {
  const score = item.importance_score || 3;
  const scoreInfo = scoreLabels[score] || scoreLabels[3];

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
        {item.tags && item.tags.length > 0 && (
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
            {/* Star rating */}
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 w-1.5 rounded-full ${
                    s <= score ? "bg-vault-500" : "bg-gray-200 dark:bg-gray-700"
                  }`}
                />
              ))}
              <span className={`ml-1 font-medium ${scoreInfo.color}`}>
                {scoreInfo.text}
              </span>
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
