"use client";

import { useState } from "react";
import KnowledgeCard, { KnowledgeItem } from "../components/KnowledgeCard";
import { DEMO_ITEMS } from "../lib/demo-data";

const API = process.env.NEXT_PUBLIC_API_URL || "";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<KnowledgeItem[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);

    if (!API) {
      // Demo: simple keyword match
      const kw = query.toLowerCase();
      const matched = DEMO_ITEMS.filter(
        (i) =>
          i.title.toLowerCase().includes(kw) ||
          (i.summary?.toLowerCase().includes(kw)) ||
          i.raw_content.toLowerCase().includes(kw) ||
          i.tags.some((t) => t.includes(kw))
      );
      setResults(matched);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API}/api/items/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim(), limit: 20 }),
      });
      const data = await res.json();
      setResults(data.items);
    } catch {
      // Fallback to demo
      const kw = query.toLowerCase();
      setResults(
        DEMO_ITEMS.filter(
          (i) =>
            i.title.toLowerCase().includes(kw) ||
            i.raw_content.toLowerCase().includes(kw)
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 pb-4">
      <h1 className="text-lg font-bold">Semantic Search</h1>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Search your vault using natural language
      </p>

      {/* Search input */}
      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          placeholder="e.g., How to improve focus while studying"
          className="input-field flex-1"
          autoFocus
        />
        <button
          onClick={handleSearch}
          disabled={!query.trim() || loading}
          className="btn-primary shrink-0 px-4"
        >
          {loading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          )}
        </button>
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-vault-500 border-t-transparent" />
        </div>
      ) : searched && results.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-sm text-gray-400">No matching results</p>
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((item) => (
            <KnowledgeCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
