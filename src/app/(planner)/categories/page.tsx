"use client";
import { useState } from "react";
import { Archive, MoreHorizontal, Plus, RotateCcw } from "lucide-react";
import { usePlanner } from "@/components/planner-provider";
import { useEditor } from "@/components/editors";
import { CategoryIcon, EmptyState, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
export default function CategoriesPage() {
  const { categories, goals, tasks, saveCategory } = usePlanner(),
    { openCategory } = useEditor();
  const [showArchived, setShowArchived] = useState(false),
    [busy, setBusy] = useState(false);
  const filtered = categories.filter((c) => showArchived || !c.isArchived);
  return (
    <>
      <PageHeader
        eyebrow="HAYATININ ALANLARI"
        title="Kategoriler"
        description="Planlarını sana anlamlı gelen alanlara ayır."
        action={
          <Button onClick={() => openCategory()}>
            <Plus />
            Yeni kategori
          </Button>
        }
      />
      <label className="mb-6 flex items-center gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          className="accent-primary"
          checked={showArchived}
          onChange={(e) => setShowArchived(e.target.checked)}
        />
        Arşivlenen kategorileri göster
      </label>
      {filtered.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((category) => (
            <article
              key={category.id}
              className="rounded-xl border bg-card p-5"
            >
              <div className="flex items-start justify-between">
                <span
                  className="rounded-lg p-3"
                  style={{
                    backgroundColor: `${category.color}15`,
                    color: category.color,
                  }}
                >
                  <CategoryIcon name={category.icon} className="size-5" />
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`${category.name}: düzenle`}
                  onClick={() => openCategory(category)}
                >
                  <MoreHorizontal />
                </Button>
              </div>
              <h2 className="mt-4 flex items-center gap-2 font-semibold">
                {category.name}
                {category.isArchived && (
                  <span className="rounded bg-muted px-2 py-1 text-[9px] font-normal text-muted-foreground">
                    Arşiv
                  </span>
                )}
              </h2>
              <p className="mt-2 min-h-8 text-xs leading-relaxed text-muted-foreground">
                {category.description ||
                  "Bu alan için bir açıklama ekleyebilirsin."}
              </p>
              <div className="mt-5 flex items-center justify-between border-t pt-4 text-[11px] text-muted-foreground">
                <span>
                  {goals.filter((g) => g.categoryId === category.id).length}{" "}
                  hedef ·{" "}
                  {tasks.filter((t) => t.categoryId === category.id).length}{" "}
                  görev
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  className="h-7 px-2 text-[10px]"
                  onClick={async () => {
                    setBusy(true);
                    await saveCategory({
                      ...category,
                      isArchived: !category.isArchived,
                    });
                    setBusy(false);
                  }}
                >
                  {category.isArchived ? (
                    <RotateCcw className="size-3" />
                  ) : (
                    <Archive className="size-3" />
                  )}
                  {category.isArchived ? "Geri al" : "Arşivle"}
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Her şeyin bir yeri olsun"
          description="Kendi kategorilerini, renklerini ve ikonlarını oluştur. İstediğin kadar alan ekleyebilirsin."
          onAdd={() => openCategory()}
          action="Kategori oluştur"
        />
      )}
    </>
  );
}
