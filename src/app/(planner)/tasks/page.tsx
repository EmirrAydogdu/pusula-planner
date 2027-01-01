"use client";
import { useState } from "react";
import { ListFilter, Plus, Search, X } from "lucide-react";
import { usePlanner } from "@/components/planner-provider";
import { useEditor } from "@/components/editors";
import { EmptyState, PageHeader } from "@/components/shared";
import { TaskList } from "@/components/task-list";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/fields";
import { priorityLabels, statusLabels } from "@/lib/types";
import { dayKey, isOverdue, isOnDay } from "@/lib/planner";
export default function TasksPage() {
  const { tasks, categories, profile } = usePlanner(),
    { openTask } = useEditor();
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [status, setStatus] = useState(""),
    [priority, setPriority] = useState(""),
    [date, setDate] = useState(""),
    [day, setDay] = useState("");
  const [includeChildren, setIncludeChildren] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const timeZone = profile?.timeZone || "Europe/Istanbul";
  const filtered = tasks.filter(
    (t) =>
      (includeChildren || !t.parentTaskId) &&
      t.title
        .toLocaleLowerCase("tr")
        .includes(search.toLocaleLowerCase("tr")) &&
      (!category || t.categoryId === category) &&
      (!status || t.status === status) &&
      (!priority || t.priority === priority) &&
      (!day || isOnDay(t, day, timeZone)) &&
      (!date ||
        (date === "today"
          ? isOnDay(t, dayKey(new Date(), timeZone), timeZone)
          : date === "undated"
            ? !t.startsAt && !t.endsAt
            : isOverdue(t, timeZone))),
  );
  const hasFilters = search || category || status || priority || date || day;
  return (
    <>
      <PageHeader
        eyebrow="GÜNÜNÜ ŞEKİLLENDİR"
        title="Görevler"
        description="Aklındakileri bir plana dönüştür. Her seferinde bir görev."
        action={
          <Button onClick={() => openTask()}>
            <Plus />
            Yeni görev
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { value: "", label: "Tüm görevler" },
          { value: "today", label: "Bugün" },
          { value: "overdue", label: "Gecikenler" },
          { value: "undated", label: "Tarihsiz" },
        ].map((tab) => (
          <Button
            key={tab.value}
            variant={date === tab.value ? "default" : "ghost"}
            size="sm"
            onClick={() => setDate(tab.value)}
          >
            {tab.label}
          </Button>
        ))}
      </div>
      <section className="rounded-3xl border border-border/60 bg-card/60 shadow-[0_8px_40px_-28px_rgba(0,0,0,0.18)]">
        <div className="flex flex-wrap items-end gap-3 border-b p-4">
          <div className="relative min-w-40 flex-1">
            <Search className="absolute top-3 left-3 size-4 text-muted-foreground" />
            <Input
              aria-label="Görev ara"
              placeholder="Görevlerde ara…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button
            variant="outline"
            className="rounded-full"
            aria-expanded={showFilters}
            aria-controls="task-filters"
            onClick={() => setShowFilters(!showFilters)}
          >
            <ListFilter />
            Filtreler
          </Button>
        </div>
        <div
          id="task-filters"
          aria-hidden={!showFilters}
          inert={!showFilters}
          className={`grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none ${showFilters ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        >
          <div className="overflow-hidden">
            <div className="flex flex-wrap items-end gap-3 p-4">
              <Field label="Kategori">
                <Select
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
              </Field>
              <Field label="Durum">
                <Select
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
              </Field>
              <Field label="Öncelik">
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="">Tüm öncelikler</option>
                  {Object.entries(priorityLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Tarih">
                <Input
                  type="date"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                />
              </Field>
              {hasFilters && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Filtreleri temizle"
                  onClick={() => {
                    setSearch("");
                    setCategory("");
                    setStatus("");
                    setPriority("");
                    setDate("");
                    setDay("");
                  }}
                >
                  <X />
                </Button>
              )}
            </div>
          </div>
        </div>
        <div className="px-4 pb-4 sm:px-6">
          <div className="flex items-center gap-2 pt-4 pb-1 text-[10px] text-muted-foreground">
            <ListFilter className="size-3" />
            {filtered.length} görev
            <label className="ml-auto flex items-center gap-2">
              <input
                type="checkbox"
                className="accent-primary"
                checked={includeChildren}
                onChange={(event) => setIncludeChildren(event.target.checked)}
              />
              Alt görevleri göster
            </label>
          </div>
          {filtered.length ? (
            <TaskList items={filtered} />
          ) : (
            <div className="py-6">
              <EmptyState
                title={
                  hasFilters
                    ? "Eşleşen görev bulunamadı"
                    : "Zihninde tutma, buraya yaz"
                }
                description={
                  hasFilters
                    ? "Farklı filtrelerle yeniden deneyebilirsin."
                    : "Bağımsız bir görev oluşturabilir ya da bir hedefe bağlayabilirsin."
                }
                onAdd={() => openTask()}
                action="Görev oluştur"
              />
            </div>
          )}
        </div>
      </section>
    </>
  );
}
