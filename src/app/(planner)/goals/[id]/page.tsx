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
  Progress,
  SectionTitle,
} from "@/components/shared";
import { TaskList } from "@/components/task-list";
import { GoalCard } from "@/components/goal-card";
import { Button } from "@/components/ui/button";
import { displayDate, goalProgress } from "@/lib/planner";
import { goalTypeLabels, priorityLabels, statusLabels } from "@/lib/types";
export default function GoalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params),
    { goals, tasks, categories, profile } = usePlanner(),
    { openGoal, openTask } = useEditor();
  const goal = goals.find((g) => g.id === id);
  if (!goal)
    return (
      <EmptyState
        title="Hedef bulunamadı"
        description="Silinmiş olabilir veya bu hesaba ait değildir. Hedefler sayfasına dönebilirsin."
      />
    );
  const category = categories.find((c) => c.id === goal.categoryId),
    progress = goalProgress(goal, tasks, goals),
    childGoals = goals.filter((g) => g.parentGoalId === goal.id),
    childTasks = tasks.filter((t) => t.goalId === goal.id && !t.parentTaskId),
    timeZone = profile?.timeZone || "Europe/Istanbul";
  return (
    <>
      <Link
        href={goal.parentGoalId ? `/goals/${goal.parentGoalId}` : "/goals"}
        className="mb-6 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="size-3" />
        {goal.parentGoalId ? "Üst hedefe dön" : "Tüm hedefler"}
      </Link>
      <PageHeader
        eyebrow={goalTypeLabels[goal.type]}
        title={goal.title}
        description={goal.description || "Her adım seni hedefine yaklaştırır."}
        action={
          <Button variant="outline" onClick={() => openGoal(goal)}>
            <Pencil />
            Düzenle
          </Button>
        }
      />
      <section className="mb-8 rounded-xl border bg-card p-5">
        <div className="mb-5 flex flex-wrap gap-5 text-xs">
          <CategoryBadge category={category} />
          <span className="text-muted-foreground">
            {statusLabels[goal.status]}
          </span>
          <span className="text-muted-foreground">
            {priorityLabels[goal.priority]} öncelik
          </span>
          <span className="text-muted-foreground">
            {displayDate(goal.startsOn, timeZone)} →{" "}
            {displayDate(goal.endsOn, timeZone)}
          </span>
        </div>
        <div className="mb-3 flex justify-between text-sm">
          <span>
            {goal.type === "numeric"
              ? `${goal.currentValue.toLocaleString("tr-TR")} / ${goal.targetValue.toLocaleString("tr-TR")} ${goal.unit}`
              : "Genel ilerleme"}
          </span>
          <strong>%{progress}</strong>
        </div>
        <Progress value={progress} color={category?.color} />
        {goal.type === "numeric" && (
          <p className="mt-3 text-xs text-muted-foreground">
            Başlangıç: {goal.startValue.toLocaleString("tr-TR")} {goal.unit}.
            Alt görevlerdeki sayılar ara hedefleri gösterir ve bu değere
            eklenmez.
          </p>
        )}
      </section>
      <section className="mb-8">
        <SectionTitle
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                openGoal({ parentGoalId: goal.id, categoryId: goal.categoryId })
              }
            >
              <Plus />
              Alt hedef
            </Button>
          }
        >
          Alt hedefler
        </SectionTitle>
        {childGoals.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {childGoals.map((g) => (
              <GoalCard key={g.id} goal={g} />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed p-6 text-xs text-muted-foreground">
            Bu hedefe bağlı alt hedef yok.
          </p>
        )}
      </section>
      <section className="rounded-xl border bg-card p-5">
        <SectionTitle
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                openTask({ goalId: goal.id, categoryId: goal.categoryId })
              }
            >
              <Plus />
              Görev ekle
            </Button>
          }
        >
          Hedefin adımları
        </SectionTitle>
        <p className="mb-3 text-[11px] text-muted-foreground">
          Tutamaktan sürükleyerek veya oklarla sırala. Bir görevin + düğmesiyle
          alt görev ekle.
        </p>
        {childTasks.length ? (
          <TaskList items={childTasks} sortable showChildren />
        ) : (
          <EmptyState
            title="İlk adımı belirle"
            description="Bu hedefe ulaşmak için yapacağın görevleri ekle."
            onAdd={() =>
              openTask({ goalId: goal.id, categoryId: goal.categoryId })
            }
            action="Görev oluştur"
          />
        )}
      </section>
    </>
  );
}
