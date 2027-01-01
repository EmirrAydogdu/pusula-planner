"use client";
import { use } from "react";
import Link from "next/link";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import { usePlanner } from "@/components/planner-provider";
import { useEditor } from "@/components/editors";
import {
  CategoryBadge,
  EmptyState,
  PageHeader,
  SectionTitle,
} from "@/components/shared";
import { TaskList } from "@/components/task-list";
import { Button } from "@/components/ui/button";
import { displayDate } from "@/lib/planner";
import { priorityLabels, statusLabels } from "@/lib/types";
export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params),
    { tasks, categories, goals, profile } = usePlanner(),
    { openTask } = useEditor();
  const task = tasks.find((t) => t.id === id);
  if (!task)
    return (
      <EmptyState
        title="Görev bulunamadı"
        description="Silinmiş olabilir veya bu hesaba ait değildir."
      />
    );
  const category = categories.find((c) => c.id === task.categoryId),
    goal = goals.find((g) => g.id === task.goalId),
    children = tasks.filter((t) => t.parentTaskId === id),
    timeZone = task.allDay ? "UTC" : profile?.timeZone || "Europe/Istanbul";
  return (
    <>
      <Link
        href={task.parentTaskId ? `/tasks/${task.parentTaskId}` : "/tasks"}
        className="mb-6 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="size-3" />
        {task.parentTaskId ? "Üst göreve dön" : "Tüm görevler"}
      </Link>
      <PageHeader
        eyebrow={task.parentTaskId ? "ALT GÖREV" : "ANA GÖREV"}
        title={task.title}
        description={
          task.description || "Adımlarını belirle, planını hayata geçir."
        }
        action={
          <Button variant="outline" onClick={() => openTask(task)}>
            <Pencil />
            Düzenle
          </Button>
        }
      />
      <div className="mb-8 flex flex-wrap items-center gap-5 rounded-3xl border border-border/60 bg-card/90 p-5 shadow-[0_8px_30px_-20px_rgba(0,0,0,0.2)] text-xs text-muted-foreground">
        <CategoryBadge category={category} />
        <span>{statusLabels[task.status]}</span>
        <span>{priorityLabels[task.priority]} öncelik</span>
        <span>
          {displayDate(task.startsAt, timeZone, !task.allDay)} →{" "}
          {displayDate(task.endsAt, timeZone, !task.allDay)}
        </span>
        {goal && (
          <Link href={`/goals/${goal.id}`} className="text-primary">
            Hedef: {goal.title}
          </Link>
        )}
        {task.targetValue !== null && (
          <span>Ara hedef: {task.targetValue.toLocaleString("tr-TR")}</span>
        )}
      </div>
      <section className="rounded-3xl border border-border/60 bg-card/90 p-5 shadow-[0_8px_30px_-20px_rgba(0,0,0,0.2)]">
        <SectionTitle
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                openTask({
                  parentTaskId: id,
                  goalId: task.goalId,
                  categoryId: task.categoryId,
                })
              }
            >
              <Plus />
              Alt görev ekle
            </Button>
          }
        >
          Alt görevler
        </SectionTitle>
        <p className="mb-3 text-[11px] text-muted-foreground">
          {children.filter((child) => child.status === "completed").length} /{" "}
          {children.length} adım tamamlandı
        </p>
        {children.length ? (
          <TaskList items={children} sortable />
        ) : (
          <EmptyState
            title="Görevini küçük adımlara ayır"
            description="Bu göreve bağlı alt görevleri burada yönetebilirsin."
            onAdd={() =>
              openTask({
                parentTaskId: id,
                goalId: task.goalId,
                categoryId: task.categoryId,
              })
            }
            action="Alt görev oluştur"
          />
        )}
      </section>
    </>
  );
}
