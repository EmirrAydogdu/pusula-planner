"use client";
import {
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  Circle,
  Coffee,
  Dumbbell,
  GraduationCap,
  Heart,
  Leaf,
  Loader2,
  Palette,
  PiggyBank,
  Plus,
  Sparkles,
  Target,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./ui/button";
import type { Category } from "@/lib/types";
export const categoryIcons: Record<string, LucideIcon> = {
  target: Target,
  wallet: Wallet,
  heart: Heart,
  briefcase: BriefcaseBusiness,
  book: BookOpen,
  dumbbell: Dumbbell,
  users: Users,
  leaf: Leaf,
  sparkles: Sparkles,
  graduation: GraduationCap,
  savings: PiggyBank,
  coffee: Coffee,
  palette: Palette,
};
export function CategoryIcon({
  name,
  className = "size-4",
}: {
  name: string;
  className?: string;
}) {
  const Icon = categoryIcons[name] || Circle;
  return <Icon className={className} />;
}
export function CategoryBadge({ category }: { category?: Category }) {
  return category ? (
    <span className="inline-flex max-w-full items-center gap-1.5 truncate text-xs text-muted-foreground">
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: category.color }}
      />
      {category.name}
      {category.isArchived && " · Arşiv"}
    </span>
  ) : (
    <span className="text-xs text-muted-foreground">Kategorisiz</span>
  );
}
export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
          {eyebrow}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
export function EmptyState({
  title,
  description,
  onAdd,
  action = "Yeni oluştur",
}: {
  title: string;
  description: string;
  onAdd?: () => void;
  action?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-10 text-center">
      <div className="mb-3 rounded-xl bg-muted p-3 text-muted-foreground">
        <Target className="size-5" />
      </div>
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {description}
      </p>
      {onAdd && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onAdd}>
          <Plus />
          {action}
        </Button>
      )}
    </div>
  );
}
export function LoadingState() {
  return (
    <div
      role="status"
      className="flex min-h-64 items-center justify-center gap-2 text-sm text-muted-foreground"
    >
      <Loader2 className="size-4 animate-spin" />
      Veriler yükleniyor…
    </div>
  );
}
export function Progress({ value, color }: { value: number; color?: string }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="İlerleme"
      className="h-1.5 overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
        style={{ width: `${value}%`, backgroundColor: color }}
      />
    </div>
  );
}
export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}
export function SmallArrow() {
  return <ArrowUpRight className="size-4" />;
}
