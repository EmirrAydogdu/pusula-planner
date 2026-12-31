"use client";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { usePlanner } from "@/components/planner-provider";
import { useEditor } from "@/components/editors";
import { EmptyState, PageHeader } from "@/components/shared";
import { GoalCard } from "@/components/goal-card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/fields";
import { statusLabels } from "@/lib/types";
export default function GoalsPage() {
  const { goals, categories } = usePlanner(),
    { openGoal } = useEditor();
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [status, setStatus] = useState(""),
    [includeChildren, setIncludeChildren] = useState(false);
  const filtered = goals.filter(
    (g) =>
      (includeChildren || !g.parentGoalId) &&
      g.title
        .toLocaleLowerCase("tr")
        .includes(search.toLocaleLowerCase("tr")) &&
      (!category || g.categoryId === category) &&
      (!status || g.status === status),
  );
  return (
    <>
      <PageHeader
        eyebrow="BÜYÜK RESMİ GÖR"
        title="Hedefler"
        description="Senin için önemli olanı belirle, ilerlemene alan aç."
        action={
          <Button onClick={() => openGoal()}>
            <Plus />
            Yeni hedef
          </Button>
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute top-3 left-3 size-4 text-muted-foreground" />
          <Input
            aria-label="Hedef ara"
            placeholder="Hedeflerde ara…"
            className="bg-card pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          aria-label="Kategori filtresi"
          className="w-auto bg-card"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Tüm kategoriler</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Durum filtresi"
          className="w-auto bg-card"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Tüm durumlar</option>
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            className="accent-primary"
            checked={includeChildren}
            onChange={(e) => setIncludeChildren(e.target.checked)}
          />
          Alt hedefleri göster
        </label>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        {filtered.length} hedef
      </p>
      {filtered.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Yeni bir hedefe yer aç"
          description="Bir hedef oluştur ya da arama filtrelerini değiştir."
          onAdd={() => openGoal()}
          action="Hedef oluştur"
        />
      )}
    </>
  );
}
