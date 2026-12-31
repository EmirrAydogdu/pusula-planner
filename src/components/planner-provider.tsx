"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { createClient, isConfigured } from "@/lib/supabase/client";
import type { Category, Goal, Profile, Task } from "@/lib/types";
import {
  categorySchema,
  goalSchema,
  profileSchema,
  taskSchema,
} from "@/lib/validation";

type PlannerContextValue = {
  user: User | null;
  profile: Profile | null;
  categories: Category[];
  goals: Goal[];
  tasks: Task[];
  authLoading: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  saveCategory: (value: Partial<Category>) => Promise<boolean>;
  saveGoal: (value: Partial<Goal>) => Promise<boolean>;
  saveTask: (value: Partial<Task>) => Promise<boolean>;
  saveProfile: (value: Profile) => Promise<boolean>;
  remove: (
    table: "categories" | "goals" | "tasks",
    id: string,
  ) => Promise<boolean>;
  reorderTasks: (ids: string[]) => Promise<boolean>;
};
const PlannerContext = createContext<PlannerContextValue | null>(null);
function errorMessage(error: unknown) {
  if (error && typeof error === "object" && "issues" in error)
    return (error as { issues: { message: string }[] }).issues[0].message;
  if (error && typeof error === "object" && "code" in error) {
    const code = String(error.code);
    if (["PGRST205", "42P01"].includes(code))
      return "Veritabanı tabloları bulunamadı. README’deki migration adımını tamamlayın.";
    if (code === "23503")
      return "İlişkili kayıt bulunamadı veya başka bir kullanıcıya ait. Verileri yeniden yükleyin.";
    if (code === "42501")
      return "Bu işlem için oturumunuzu ve veritabanı erişim politikalarını kontrol edin.";
    if (code === "23514" || code === "P0001")
      return "Tarihleri, sayısal değerleri ve üst kayıt ilişkilerini kontrol edin.";
  }
  return "İşlem tamamlanamadı. İnternet bağlantınızı ve Supabase ayarlarını kontrol edip yeniden deneyin.";
}
export function PlannerProvider({ children }: { children: ReactNode }) {
  const [supabase] = useState(() => (isConfigured ? createClient() : null));
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [authLoading, setAuthLoading] = useState(isConfigured);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const authUserId = useRef<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    function acceptUser(nextUser: User | null) {
      if (!active) return;
      if (authUserId.current !== (nextUser?.id ?? null)) {
        authUserId.current = nextUser?.id ?? null;
        requestId.current++;
        setCategories([]);
        setGoals([]);
        setTasks([]);
        setProfile(null);
        setError(null);
        setLoading(Boolean(nextUser));
      }
      setUser((previous) =>
        previous?.id === nextUser?.id ? previous : nextUser,
      );
      setAuthLoading(false);
    }
    supabase.auth
      .getUser()
      .then(({ data }) => {
        acceptUser(data.user);
      })
      .catch(() => {
        if (active) setAuthLoading(false);
      });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      acceptUser(session?.user ?? null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [supabase]);

  const refresh = useCallback(async () => {
    if (!supabase || !user) return;
    const currentRequest = ++requestId.current;
    setError(null);
    try {
      async function readAll(table: "categories" | "goals" | "tasks") {
        const rows = [];
        for (let from = 0; ; from += 1000) {
          const { data, error } = await supabase!
            .from(table)
            .select("*")
            .eq("userId", user!.id)
            .order("id")
            .range(from, from + 999);
          if (error) throw error;
          rows.push(...data);
          if (data.length < 1000) break;
        }
        return rows;
      }
      const [profileResult, categoryRows, goalRows, taskRows] =
        await Promise.all([
          supabase.from("profiles").select("*").eq("id", user.id).single(),
          readAll("categories"),
          readAll("goals"),
          readAll("tasks"),
        ]);
      if (profileResult.error) throw profileResult.error;
      if (currentRequest !== requestId.current) return;
      setProfile(profileResult.data);
      setCategories(
        (categoryRows as Category[]).sort((a, b) =>
          a.name.localeCompare(b.name, "tr"),
        ),
      );
      setGoals(
        (goalRows as Goal[]).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        ),
      );
      setTasks(
        (taskRows as Task[]).sort(
          (a, b) =>
            a.position - b.position || a.createdAt.localeCompare(b.createdAt),
        ),
      );
    } catch (error) {
      if (currentRequest === requestId.current) setError(errorMessage(error));
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [supabase, user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (user) void refresh();
    }, 0);
    return () => {
      clearTimeout(timer);
    };
  }, [user, refresh]);
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  async function mutate(
    action: () => PromiseLike<{ error: unknown }>,
    message: string,
  ) {
    if (!supabase || !user) {
      toast.error("Lütfen yeniden giriş yapın.");
      return false;
    }
    try {
      const { error } = await action();
      if (error) throw error;
      await refresh();
      toast.success(message);
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  }
  const saveCategory = (value: Partial<Category>) =>
    mutate(
      () =>
        supabase!.from("categories").upsert({
          ...categorySchema.parse(value),
          ...(value.id ? { id: value.id } : {}),
          userId: user!.id,
        }),
      "Kategori kaydedildi.",
    );
  const saveGoal = (value: Partial<Goal>) =>
    mutate(
      () =>
        supabase!.from("goals").upsert({
          ...goalSchema.parse(value),
          ...(value.id ? { id: value.id } : {}),
          userId: user!.id,
        }),
      "Hedef kaydedildi.",
    );
  const saveTask = (value: Partial<Task>) =>
    mutate(
      () =>
        supabase!.from("tasks").upsert({
          ...taskSchema.parse(value),
          ...(value.id ? { id: value.id } : {}),
          userId: user!.id,
        }),
      "Görev kaydedildi.",
    );
  const saveProfile = (value: Profile) =>
    mutate(
      () =>
        supabase!
          .from("profiles")
          .update(profileSchema.parse(value))
          .eq("id", user!.id),
      "Ayarlar kaydedildi.",
    );
  const remove = (table: "categories" | "goals" | "tasks", id: string) =>
    mutate(
      () => supabase!.from(table).delete().eq("id", id).eq("userId", user!.id),
      "Kayıt silindi.",
    );
  const reorderTasks = (ids: string[]) =>
    mutate(
      () => supabase!.rpc("reorder_tasks", { task_ids: ids }),
      "Görev sırası güncellendi.",
    );
  return (
    <PlannerContext.Provider
      value={{
        user,
        profile,
        categories,
        goals,
        tasks,
        authLoading,
        loading,
        error,
        refresh,
        saveCategory,
        saveGoal,
        saveTask,
        saveProfile,
        remove,
        reorderTasks,
      }}
    >
      {children}
    </PlannerContext.Provider>
  );
}
export function usePlanner() {
  const context = useContext(PlannerContext);
  if (!context) throw new Error("PlannerProvider is required");
  return context;
}
