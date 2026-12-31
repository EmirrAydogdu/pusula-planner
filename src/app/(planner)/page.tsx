"use client";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCheck,
  Flag,
  ListTodo,
  Plus,
  Target,
  TriangleAlert,
} from "lucide-react";
import { addDays, format, startOfWeek } from "date-fns";
import { usePlanner } from "@/components/planner-provider";
import { useEditor } from "@/components/editors";
import { Button } from "@/components/ui/button";
import {
  CategoryIcon,
  EmptyState,
  PageHeader,
  Progress,
  SectionTitle,
} from "@/components/shared";
import { GoalCard } from "@/components/goal-card";
import { TaskList } from "@/components/task-list";
import {
  dayKey,
  displayDate,
  goalProgress,
  isActive,
  isOnDay,
  isOverdue,
  yearStats,
  taskDayKey,
} from "@/lib/planner";

export default function Dashboard() {
  const { profile, user, goals, tasks, categories } = usePlanner();
  const { openTask, openGoal, openCategory } = useEditor();
  const timeZone = profile?.timeZone || "Europe/Istanbul",
    now = new Date(),
    today = dayKey(now, timeZone),
    year = yearStats(timeZone, now);
  const todayTasks = tasks.filter(
    (t) => isOnDay(t, today, timeZone) && t.status !== "cancelled",
  );
  const activeGoals = goals.filter(
    (g) => g.status !== "cancelled" && !g.parentGoalId,
  );
  const completeGoals = goals.filter(
    (g) => g.status !== "cancelled" && goalProgress(g, tasks, goals) === 100,
  );
  const completedToday = todayTasks.filter(
    (t) => t.status === "completed",
  ).length;
  const name =
    profile?.fullName?.split(" ")[0] || user?.email?.split("@")[0] || "";
  const upcoming = [
    ...tasks
      .filter(
        (t) =>
          isActive(t) &&
          (t.startsAt || t.endsAt) &&
          taskDayKey(t, t.startsAt || t.endsAt!, timeZone) > today &&
          taskDayKey(t, t.startsAt || t.endsAt!, timeZone) <=
            dayKey(addDays(now, 7), timeZone),
      )
      .map((t) => ({
        id: t.id,
        title: t.title,
        date: t.startsAt || t.endsAt!,
        categoryId: t.categoryId,
        kind: "task" as const,
        value: t,
        allDay: t.allDay,
      })),
    ...goals
      .filter(
        (g) =>
          g.endsOn &&
          g.endsOn >= today &&
          g.endsOn <= dayKey(addDays(now, 7), timeZone) &&
          g.status !== "cancelled" &&
          goalProgress(g, tasks, goals) < 100,
      )
      .map((g) => ({
        id: g.id,
        title: g.title,
        date: g.endsOn!,
        categoryId: g.categoryId,
        kind: "goal" as const,
        value: g,
        allDay: true,
      })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);
  const weekStart = startOfWeek(new Date(`${today}T12:00:00`), {
    weekStartsOn: profile?.weekStartsOn === 0 ? 0 : 1,
  });
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStart, index),
      key = format(date, "yyyy-MM-dd"),
      dayTasks = tasks.filter(
        (t) => isOnDay(t, key, timeZone) && t.status !== "cancelled",
      );
    return {
      key,
      label: new Intl.DateTimeFormat("tr-TR", { weekday: "short" }).format(
        date,
      ),
      total: dayTasks.length,
      completed: dayTasks.filter((t) => t.status === "completed").length,
    };
  });
  const weekMax = Math.max(1, ...weekDays.map((d) => d.total));
  const stats = [
    {
      label: "Toplam hedef",
      value: goals.length,
      foot: `${activeGoals.length} ana hedef`,
      icon: Target,
      color: "text-primary",
      bg: "bg-primary/8",
    },
    {
      label: "Tamamlanan hedef",
      value: completeGoals.length,
      foot: "İlerlemesi %100 olanlar",
      icon: CheckCheck,
      color: "text-[#5685af]",
      bg: "bg-[#5685af]/8",
    },
    {
      label: "Bekleyen görev",
      value: tasks.filter(isActive).length,
      foot: "Bekliyor ve devam ediyor",
      icon: ListTodo,
      color: "text-[#b58d45]",
      bg: "bg-[#b58d45]/8",
    },
    {
      label: "Geciken görev",
      value: tasks.filter((t) => isOverdue(t, timeZone)).length,
      foot: "Tarihi geçen açık görevler",
      icon: TriangleAlert,
      color: "text-[#c17a65]",
      bg: "bg-[#c17a65]/8",
    },
  ];
  return (
    <>
      <PageHeader
        eyebrow="GENEL BAKIŞ"
        title={`Merhaba${name ? `, ${name}` : ""} 👋`}
        description="Bugün, hedeflerine bir adım daha yaklaşmak için güzel bir gün."
        action={
          <Button onClick={() => openTask()}>
            <Plus />
            Yeni görev
          </Button>
        }
      />
      <section className="mb-6 grid gap-6 lg:grid-cols-[1fr_310px]">
        <div className="flex flex-col justify-center rounded-xl border bg-card px-6 py-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flag className="size-4 text-primary" />
              <h2 className="text-sm font-semibold">{year.year} yolculuğun</h2>
            </div>
            <span className="text-xs font-semibold text-primary">
              %{year.percent}
            </span>
          </div>
          <Progress value={year.percent} />
          <div className="mt-3 flex justify-between text-[11px] text-muted-foreground">
            <span>Her adım bir ilerleme.</span>
            <span>
              Yılın bitmesine{" "}
              <strong className="font-semibold text-foreground">
                {year.remaining} gün
              </strong>
            </span>
          </div>
        </div>
        <Link
          href="/calendar"
          className="flex items-center justify-between rounded-xl border border-primary/15 bg-primary/5 p-5"
        >
          <div>
            <p className="text-[10px] font-semibold tracking-widest text-primary">
              BUGÜNÜN ODAĞI
            </p>
            <p className="mt-2 text-sm font-medium">
              {todayTasks.length
                ? `${todayTasks.length - completedToday} görev seni bekliyor`
                : "Gününe bir plan ekle"}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {new Intl.DateTimeFormat("tr-TR", {
                dateStyle: "full",
                timeZone,
              }).format(now)}
            </p>
          </div>
          <ArrowUpRight className="size-5 text-primary" />
        </Link>
      </section>
      <section
        aria-label="İstatistikler"
        className="mb-8 grid grid-cols-2 gap-3 xl:grid-cols-4"
      >
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border bg-card p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                {stat.label}
              </span>
              <span className={`rounded-lg p-2 ${stat.bg} ${stat.color}`}>
                <stat.icon className="size-4" />
              </span>
            </div>
            <p className="mt-2 text-[30px] font-semibold tracking-tight">
              {stat.value}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              {stat.foot}
            </p>
          </div>
        ))}
      </section>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
        <div className="min-w-0 space-y-7">
          <section>
            <SectionTitle
              action={
                <Link
                  href="/goals"
                  className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary"
                >
                  Tüm hedefler
                  <ArrowRight className="size-3" />
                </Link>
              }
            >
              Hedeflerine doğru
            </SectionTitle>
            {activeGoals.length ? (
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {[...activeGoals]
                  .sort(
                    (a, b) =>
                      Number(a.status === "completed") -
                      Number(b.status === "completed"),
                  )
                  .slice(0, 3)
                  .map((g) => (
                    <GoalCard key={g.id} goal={g} />
                  ))}
              </div>
            ) : (
              <EmptyState
                title="İlk hedefinle başla"
                description="Gerçekleştirmek istediğin bir şeyi yaz. Büyük ya da küçük olması fark etmez."
                onAdd={() => openGoal()}
                action="Hedef oluştur"
              />
            )}
          </section>
          <section className="rounded-xl border bg-card p-5">
            <SectionTitle
              action={
                <span className="rounded bg-muted px-2 py-1 text-[10px] text-muted-foreground">
                  {completedToday} / {todayTasks.length} tamamlandı
                </span>
              }
            >
              Bugünün görevleri
            </SectionTitle>
            {todayTasks.length ? (
              <TaskList items={todayTasks} compact />
            ) : (
              <div className="py-8 text-center">
                <CheckCheck className="mx-auto mb-3 size-6 text-muted-foreground/50" />
                <p className="text-xs text-muted-foreground">
                  Bugün için planlanmış görev yok.
                </p>
                <button
                  onClick={() =>
                    openTask({ startsAt: `${today}T00:00:00Z`, allDay: true })
                  }
                  className="mt-3 text-xs font-medium text-primary"
                >
                  Gününü planla +
                </button>
              </div>
            )}
            <Link
              href="/tasks"
              className="mt-3 flex items-center justify-center gap-2 border-t pt-4 text-xs text-muted-foreground hover:text-primary"
            >
              Tüm görevleri gör
              <ArrowRight className="size-3" />
            </Link>
          </section>
          <section className="rounded-xl border bg-card p-5">
            <SectionTitle
              action={
                <span className="text-[10px] text-muted-foreground">
                  Planlanan / Tamamlanan
                </span>
              }
            >
              Bu haftanın ritmi
            </SectionTitle>
            <div className="mt-6 flex h-28 items-end gap-4">
              {weekDays.map((d) => (
                <div
                  key={d.key}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  title={`${d.total} görev, ${d.completed} tamamlandı`}
                >
                  <div
                    className="relative flex w-full max-w-12 items-end justify-center overflow-hidden rounded-t bg-muted"
                    style={{
                      height: `${Math.max(3, (d.total / weekMax) * 80)}px`,
                    }}
                  >
                    <div
                      className="w-full bg-primary/65"
                      style={{
                        height: `${d.total ? (d.completed / d.total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {d.label}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
        <div className="space-y-6">
          <section className="rounded-xl border bg-card p-5">
            <SectionTitle
              action={
                <CalendarClock className="size-4 text-muted-foreground" />
              }
            >
              Sıradaki planlar
            </SectionTitle>
            <p className="-mt-2 mb-5 text-[10px] text-muted-foreground">
              Önümüzdeki 7 gün
            </p>
            {upcoming.length ? (
              <div className="space-y-5">
                {upcoming.map((item) => {
                  const category = categories.find(
                    (c) => c.id === item.categoryId,
                  );
                  return (
                    <button
                      key={item.id}
                      className="flex w-full items-start gap-3 text-left"
                      onClick={() =>
                        item.kind === "task"
                          ? openTask(item.value)
                          : openGoal(item.value)
                      }
                    >
                      <span
                        className="mt-1 size-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: category?.color || "#22765c",
                        }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-medium">
                          {item.title}
                        </span>
                        <span className="mt-1.5 block text-[10px] text-muted-foreground">
                          {displayDate(
                            item.date,
                            item.allDay ? "UTC" : timeZone,
                          )}{" "}
                          · {item.kind === "goal" ? "Hedef" : "Görev"}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="py-4 text-xs leading-relaxed text-muted-foreground">
                Yakın tarihte plan yok. Takvimine yeni bir görev ekleyebilirsin.
              </p>
            )}
            <Button variant="outline" size="sm" asChild className="mt-5 w-full">
              <Link href="/calendar">
                Takvime git
                <ArrowUpRight />
              </Link>
            </Button>
          </section>
          <section className="rounded-xl border bg-card p-5">
            <SectionTitle
              action={
                <Link href="/categories" aria-label="Kategorileri yönet">
                  <ArrowUpRight className="size-4 text-muted-foreground" />
                </Link>
              }
            >
              Kategori ilerlemesi
            </SectionTitle>
            {categories.filter((c) => !c.isArchived).length ? (
              <div className="space-y-5">
                {categories
                  .filter((c) => !c.isArchived)
                  .map((category) => {
                    const categoryGoals = goals.filter(
                        (g) =>
                          g.categoryId === category.id &&
                          !g.parentGoalId &&
                          g.status !== "cancelled",
                      ),
                      progress = categoryGoals.length
                        ? Math.round(
                            categoryGoals.reduce(
                              (sum, g) => sum + goalProgress(g, tasks, goals),
                              0,
                            ) / categoryGoals.length,
                          )
                        : 0;
                    return (
                      <div key={category.id}>
                        <div className="mb-2 flex items-center justify-between text-[11px]">
                          <span className="flex items-center gap-2">
                            <span style={{ color: category.color }}>
                              <CategoryIcon
                                name={category.icon}
                                className="size-3.5"
                              />
                            </span>
                            {category.name}
                          </span>
                          <span className="text-muted-foreground">
                            %{progress}
                          </span>
                        </div>
                        <Progress value={progress} color={category.color} />
                        <p className="mt-1.5 text-[9px] text-muted-foreground">
                          {categoryGoals.length} ana hedef
                        </p>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="py-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Kategorilerle hayatının farklı alanlarına yer aç.
                </p>
                <button
                  className="mt-3 text-xs font-medium text-primary"
                  onClick={() => openCategory()}
                >
                  İlk kategorini oluştur +
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
