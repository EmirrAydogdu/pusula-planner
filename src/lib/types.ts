export type Status = "pending" | "in_progress" | "completed" | "cancelled";
export type Priority = "low" | "medium" | "high";
export type GoalType = "completion" | "numeric" | "tasks";
export type Profile = {
  id: string;
  fullName: string;
  timeZone: string;
  weekStartsOn: number;
};
export type Category = {
  id: string;
  userId: string;
  name: string;
  color: string;
  icon: string;
  description: string;
  isArchived: boolean;
  createdAt: string;
};
export type Goal = {
  id: string;
  userId: string;
  title: string;
  description: string;
  categoryId: string | null;
  parentGoalId: string | null;
  startsOn: string | null;
  endsOn: string | null;
  priority: Priority;
  status: Status;
  type: GoalType;
  startValue: number;
  currentValue: number;
  targetValue: number;
  unit: string;
  createdAt: string;
};
export type Task = {
  id: string;
  userId: string;
  title: string;
  description: string;
  categoryId: string | null;
  goalId: string | null;
  parentTaskId: string | null;
  startsAt: string | null;
  endsAt: string | null;
  allDay: boolean;
  priority: Priority;
  status: Status;
  targetValue: number | null;
  position: number;
  createdAt: string;
};
export type Tables = {
  profiles: Profile;
  categories: Category;
  goals: Goal;
  tasks: Task;
};
type DbTable<T> = {
  Row: T;
  Insert: Partial<T>;
  Update: Partial<T>;
  Relationships: [];
};
export type Database = {
  public: {
    Tables: { [K in keyof Tables]: DbTable<Tables[K]> };
    Views: Record<string, never>;
    Functions: {
      reorder_tasks: { Args: { task_ids: string[] }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
export const statusLabels: Record<Status, string> = {
  pending: "Bekliyor",
  in_progress: "Devam ediyor",
  completed: "Tamamlandı",
  cancelled: "İptal edildi",
};
export const priorityLabels: Record<Priority, string> = {
  low: "Düşük",
  medium: "Orta",
  high: "Yüksek",
};
export const goalTypeLabels: Record<GoalType, string> = {
  completion: "Tamamlanma bazlı",
  numeric: "Sayısal ilerleme",
  tasks: "Alt görev / hedef bazlı",
};
