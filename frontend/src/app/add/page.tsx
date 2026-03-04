"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const PLATFORMS = ["NOTES", "KAKAO", "OTHER"] as const;
const CONTENT_TYPES = [
  "article",
  "conversation",
  "memo",
  "link",
  "code",
  "recipe",
  "quote",
  "other",
];

export default function AddPage() {
  const router = useRouter();
  const [rawContent, setRawContent] = useState("");
  const [platform, setPlatform] = useState<string>("NOTES");
  const [sourceGroup, setSourceGroup] = useState("");
  const [contentType, setContentType] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!rawContent.trim()) return;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`${API}/api/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          raw_content: rawContent.trim(),
          platform,
          source_group: sourceGroup || null,
          content_type: contentType || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to save");
      }

      router.push("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 pb-4">
      <h1 className="text-lg font-bold">Add Knowledge</h1>

      {/* Paste area */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
          Paste your content
        </label>
        <textarea
          value={rawContent}
          onChange={(e) => setRawContent(e.target.value)}
          placeholder="Paste from Notes, KakaoTalk, or anywhere..."
          rows={10}
          className="input-field resize-none"
          autoFocus
        />
        <p className="mt-1 text-right text-[10px] text-gray-400">
          {rawContent.length} chars
        </p>
      </div>

      {/* Platform selector */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
          Platform
        </label>
        <div className="flex gap-2">
          {PLATFORMS.map((p) => (
            <button
              key={p}
              onClick={() => setPlatform(p)}
              className={`flex-1 rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                platform === p
                  ? "bg-vault-600 text-white"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
              }`}
            >
              {p === "KAKAO" ? "KakaoTalk" : p === "NOTES" ? "Notes" : "Other"}
            </button>
          ))}
        </div>
      </div>

      {/* Source group */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
          Source Group (optional)
        </label>
        <input
          type="text"
          value={sourceGroup}
          onChange={(e) => setSourceGroup(e.target.value)}
          placeholder="e.g., Study Notes, Work Chat, Book Club"
          className="input-field"
        />
      </div>

      {/* Content type */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
          Content Type (optional)
        </label>
        <div className="flex flex-wrap gap-2">
          {CONTENT_TYPES.map((ct) => (
            <button
              key={ct}
              onClick={() => setContentType(contentType === ct ? "" : ct)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                contentType === ct
                  ? "bg-vault-600 text-white"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
              }`}
            >
              {ct}
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-600 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={!rawContent.trim() || submitting}
        className="btn-primary w-full"
      >
        {submitting ? (
          <span className="flex items-center justify-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Analyzing with AI...
          </span>
        ) : (
          "Save & Structure with AI"
        )}
      </button>
    </div>
  );
}
