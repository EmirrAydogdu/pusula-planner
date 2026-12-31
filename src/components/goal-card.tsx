"use client";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MoreHorizontal } from "lucide-react";
import type { Goal } from "@/lib/types";
import { goalTypeLabels, statusLabels } from "@/lib/types";
import { goalProgress, displayDate } from "@/lib/planner";
import { usePlanner } from "./planner-provider";
import { useEditor } from "./editors";
import { CategoryBadge, CategoryIcon, Progress } from "./shared";
import { Button } from "./ui/button";
export function GoalCard({ goal }: { goal: Goal }) {
  const { categories, tasks, goals, profile } = usePlanner();
  const { openGoal } = useEditor();
  const category = categories.find((c) => c.id === goal.categoryId),
    progress = goalProgress(goal, tasks, goals);
  return (
    <article className="flex min-w-0 flex-col rounded-xl border bg-card p-5 transition-shadow hover:shadow-sm">
      <div className="mb-5 flex items-start justify-between">
        <span
          className="flex size-9 items-center justify-center rounded-lg"
          style={{
            backgroundColor: `${category?.color || "#22765c"}15`,
            color: category?.color || "#22765c",
          }}
        >
          <CategoryIcon name={category?.icon || "target"} />
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="-mt-1 -mr-2 px-2"
          aria-label={`${goal.title}: düzenle`}
          onClick={() => openGoal(goal)}
        >
          <MoreHorizontal />
        </Button>
      </div>
      <CategoryBadge category={category} />
      <Link
        href={`/goals/${goal.id}`}
        className="mt-2 flex items-start justify-between gap-2 text-[15px] font-semibold leading-snug hover:text-primary"
      >
        <span className="line-clamp-2">{goal.title}</span>
        <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      </Link>
      <p className="mt-2 mb-5 line-clamp-2 min-h-8 text-xs leading-relaxed text-muted-foreground">
        {goal.description || goalTypeLabels[goal.type]}
      </p>
      <div className="mt-auto">
        <div className="mb-2 flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground">
            {goal.type === "numeric"
              ? `${goal.currentValue.toLocaleString("tr-TR")} / ${goal.targetValue.toLocaleString("tr-TR")} ${goal.unit}`
              : statusLabels[goal.status]}
          </span>
          <span className="font-semibold">%{progress}</span>
        </div>
        <Progress value={progress} color={category?.color} />
        <div className="mt-4 flex items-center justify-between border-t pt-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <CalendarDays className="size-3" />
            {displayDate(goal.endsOn, profile?.timeZone || "Europe/Istanbul")}
          </span>
          <span>{goal.parentGoalId ? "Alt hedef" : "Hedef"}</span>
        </div>
      </div>
    </article>
  );
}
