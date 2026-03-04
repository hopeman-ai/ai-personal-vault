"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "";
const MAX_CHARS = 50000;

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
  const [success, setSuccess] = useState(false);

  const charCount = rawContent.length;
  const isOverLimit = charCount > MAX_CHARS;

  const handleSubmit = async () => {
    const trimmed = rawContent.trim();
    if (!trimmed) {
      setError("Please paste some content first.");
      return;
    }
    if (isOverLimit) {
      setError(`Content exceeds ${MAX_CHARS.toLocaleString()} character limit. Please shorten it.`);
      return;
    }
    if (!API) {
      setError("Backend not configured. Set NEXT_PUBLIC_API_URL.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess(false);

    try {
      const payload = {
        raw_content: trimmed,
        platform,
        source_group: sourceGroup.trim() || "",
        content_type: contentType || "",
      };

      console.log("[Vault] Submitting:", {
        chars: trimmed.length,
        platform,
        source_group: payload.source_group,
        content_type: payload.content_type,
      });

      const res = await fetch(`${API}/api/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      console.log("[Vault] Response status:", res.status, "data:", data);

      if (!res.ok) {
        const errMsg =
          data?.error || data?.detail || `Server error (${res.status})`;
        throw new Error(errMsg);
      }

      // Success
      setSuccess(true);
      setRawContent("");
      setSourceGroup("");
      setContentType("");

      // Navigate to dashboard after short delay to show success
      setTimeout(() => router.push("/"), 1200);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown error occurred";
      console.error("[Vault] Submit failed:", msg);
      setError(msg);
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
          placeholder="Paste from Notes, KakaoTalk, Facebook, PDF, or anywhere..."
          rows={12}
          className="input-field resize-y"
          autoFocus
        />
        <div className="mt-1 flex items-center justify-between">
          <span className="text-[10px] text-gray-400">
            Long text is auto-truncated for AI analysis, but full text is always saved.
          </span>
          <span
            className={`text-[10px] font-medium ${
              isOverLimit
                ? "text-red-500"
                : charCount > MAX_CHARS * 0.9
                  ? "text-amber-500"
                  : "text-gray-400"
            }`}
          >
            {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
          </span>
        </div>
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
        <div className="rounded-xl bg-red-50 px-4 py-3 dark:bg-red-900/20">
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
          <p className="mt-1 text-[10px] text-red-400 dark:text-red-500">
            If the error persists, try shortening the content or check the backend logs.
          </p>
        </div>
      )}

      {/* Success */}
      {success && (
        <div className="rounded-xl bg-green-50 px-4 py-3 dark:bg-green-900/20">
          <p className="text-xs font-medium text-green-600 dark:text-green-400">
            Saved successfully! Redirecting to dashboard...
          </p>
        </div>
      )}

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={!rawContent.trim() || submitting || isOverLimit}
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
