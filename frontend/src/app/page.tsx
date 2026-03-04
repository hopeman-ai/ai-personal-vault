"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import KnowledgeCard, { KnowledgeItem } from "./components/KnowledgeCard";
import FilterBar from "./components/FilterBar";
import ThemeToggle from "./components/ThemeToggle";
import { DEMO_ITEMS, DEMO_CATEGORIES, DEMO_SOURCE_GROUPS } from "./lib/demo-data";

const API = process.env.NEXT_PUBLIC_API_URL || "";

export default function Dashboard() {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<string[]>([]);
  const [sourceGroups, setSourceGroups] = useState<string[]>([]);
  const [isDemo, setIsDemo] = useState(false);

  const [filters, setFilters] = useState({
    platform: "",
    category: "",
    sourceGroup: "",
    sort: "latest",
    keyword: "",
    page: 1,
  });

  const loadDemoData = useCallback(() => {
    setIsDemo(true);
    setCategories(DEMO_CATEGORIES);
    setSourceGroups(DEMO_SOURCE_GROUPS);
  }, []);

  const fetchFilters = useCallback(async () => {
    if (!API) { loadDemoData(); return; }
    try {
      const res = await fetch(`${API}/api/items/filters`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setCategories(data.categories);
      setSourceGroups(data.source_groups);
    } catch {
      loadDemoData();
    }
  }, [loadDemoData]);

  // Client-side filtering for demo mode
  const filteredDemoItems = useMemo(() => {
    if (!isDemo) return [];
    let result = [...DEMO_ITEMS];
    if (filters.platform) result = result.filter((i) => i.platform === filters.platform);
    if (filters.category) result = result.filter((i) => i.category === filters.category);
    if (filters.sourceGroup) result = result.filter((i) => i.source_group === filters.sourceGroup);
    if (filters.keyword) {
      const kw = filters.keyword.toLowerCase();
      result = result.filter(
        (i) => i.title.toLowerCase().includes(kw) || i.raw_content.toLowerCase().includes(kw)
      );
    }
    if (filters.sort === "importance") {
      result.sort((a, b) => (b.importance_score ?? 0) - (a.importance_score ?? 0));
    } else {
      result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return result;
  }, [isDemo, filters]);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    if (isDemo) {
      setItems(filteredDemoItems);
      setTotal(filteredDemoItems.length);
      setLoading(false);
      return;
    }
    if (!API) { setLoading(false); return; }
    try {
      const params = new URLSearchParams();
      if (filters.platform) params.set("platform", filters.platform);
      if (filters.category) params.set("category", filters.category);
      if (filters.sourceGroup) params.set("source_group", filters.sourceGroup);
      if (filters.keyword) params.set("keyword", filters.keyword);
      params.set("sort", filters.sort);
      params.set("page", String(filters.page));

      const res = await fetch(`${API}/api/items?${params}`);
      const data = await res.json();
      setItems(data.items);
      setTotal(data.total);
    } catch {
      /* empty */
    } finally {
      setLoading(false);
    }
  }, [filters, isDemo, filteredDemoItems]);

  useEffect(() => {
    fetchFilters();
  }, [fetchFilters]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleFilter = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  return (
    <div className="space-y-4 pb-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">AI Personal Vault</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {total} items saved
            {isDemo && (
              <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                DEMO
              </span>
            )}
          </p>
        </div>
        <ThemeToggle />
      </div>

      {/* Filters */}
      <FilterBar
        platform={filters.platform}
        category={filters.category}
        sourceGroup={filters.sourceGroup}
        sort={filters.sort}
        keyword={filters.keyword}
        categories={categories}
        sourceGroups={sourceGroups}
        onFilter={handleFilter}
      />

      {/* Cards */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-vault-500 border-t-transparent" />
        </div>
      ) : items.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-sm text-gray-400">No items yet</p>
          <p className="mt-1 text-xs text-gray-400">
            Tap + to add your first knowledge
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <KnowledgeCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-center gap-4 pt-2">
          <button
            disabled={filters.page <= 1}
            onClick={() =>
              setFilters((p) => ({ ...p, page: p.page - 1 }))
            }
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-vault-600 disabled:opacity-30"
          >
            Prev
          </button>
          <span className="text-xs text-gray-400">
            Page {filters.page} of {Math.ceil(total / 20)}
          </span>
          <button
            disabled={filters.page >= Math.ceil(total / 20)}
            onClick={() =>
              setFilters((p) => ({ ...p, page: p.page + 1 }))
            }
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-vault-600 disabled:opacity-30"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
