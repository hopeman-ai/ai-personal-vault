"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { KnowledgeItem } from "../../components/KnowledgeCard";
import { DEMO_ITEMS } from "../../lib/demo-data";

const API = process.env.NEXT_PUBLIC_API_URL || "";

export default function ItemDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [item, setItem] = useState<KnowledgeItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    if (!API) {
      // Demo mode
      const found = DEMO_ITEMS.find((i) => i.id === Number(id));
      setItem(found ?? null);
      setIsDemo(true);
      setLoading(false);
      return;
    }
    fetch(`${API}/api/items/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(setItem)
      .catch(() => {
        const found = DEMO_ITEMS.find((i) => i.id === Number(id));
        if (found) { setItem(found); setIsDemo(true); }
        else router.push("/");
      })
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleDelete = async () => {
    if (isDemo) { router.push("/"); return; }
    if (!confirm("Delete this item?")) return;
    await fetch(`${API}/api/items/${id}`, { method: "DELETE" });
    router.push("/");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-vault-500 border-t-transparent" />
      </div>
    );
  }

  if (!item) return null;

  return (
    <div className="space-y-5 pb-4">
      {/* Back button */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        Back
      </button>

      {/* Title & meta */}
      <div className="space-y-2">
        <h1 className="text-xl font-bold leading-tight">{item.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-400">
          <span className="rounded-full bg-vault-100 px-2 py-0.5 font-medium text-vault-700 dark:bg-vault-900/30 dark:text-vault-300">
            {item.platform}
          </span>
          {item.category && (
            <span className="rounded bg-gray-100 px-2 py-0.5 dark:bg-gray-800">
              {item.category}
            </span>
          )}
          {item.difficulty && <span>{item.difficulty}</span>}
          {item.source_group && <span>{item.source_group}</span>}
          <span>
            {new Date(item.created_at).toLocaleDateString("ko-KR", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </span>
        </div>
      </div>

      {/* Summary */}
      {item.summary && (
        <div className="card">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
            AI Summary
          </p>
          <p className="mt-1 text-sm leading-relaxed">{item.summary}</p>
        </div>
      )}

      {/* Tags */}
      {item.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-lg bg-vault-50 px-2.5 py-1 text-xs font-medium text-vault-700 dark:bg-vault-900/30 dark:text-vault-300"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Importance score */}
      <div className="card flex items-center gap-3">
        <span className="text-xs font-medium text-gray-500">Importance</span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`h-3 w-3 rounded-full ${
                s <= (item.importance_score || 3)
                  ? "bg-vault-500"
                  : "bg-gray-200 dark:bg-gray-700"
              }`}
            />
          ))}
        </div>
        <span className="text-xs font-bold text-vault-600">
          {item.importance_score || 3} / 5
        </span>
      </div>

      {/* Raw content */}
      <div>
        <p className="mb-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
          Original Content
        </p>
        <div className="card max-h-80 overflow-y-auto">
          <pre className="whitespace-pre-wrap text-xs leading-relaxed">
            {item.raw_content}
          </pre>
        </div>
      </div>

      {/* Delete */}
      <button
        onClick={handleDelete}
        className="w-full rounded-xl border border-red-200 py-3 text-xs font-semibold text-red-500 transition-colors hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-900/20"
      >
        Delete Item
      </button>
    </div>
  );
}
