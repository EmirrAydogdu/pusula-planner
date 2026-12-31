"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  Sun,
  Tags,
  Target,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { usePlanner } from "./planner-provider";
import { createClient, isConfigured } from "@/lib/supabase/client";
import { SetupScreen } from "./setup";
import { Button } from "./ui/button";
import { LoadingState } from "./shared";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/", label: "Genel Bakış", icon: LayoutDashboard },
  { href: "/calendar", label: "Takvim", icon: CalendarDays },
  { href: "/goals", label: "Hedefler", icon: Target },
  { href: "/tasks", label: "Görevler", icon: CheckCheck },
  { href: "/categories", label: "Kategoriler", icon: Tags },
];
export function AppShell({ children }: { children: ReactNode }) {
  const { user, profile, authLoading, loading, error, refresh } = usePlanner();
  const pathname = usePathname(),
    router = useRouter();
  const [collapsed, setCollapsed] = useState(false),
    [mobileOpen, setMobileOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (isConfigured && !authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);
  if (!isConfigured) return <SetupScreen />;
  if (authLoading || !user) return <LoadingState />;
  const isActivePage = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);
  const activePage =
    navigation.find((item) => isActivePage(item.href))?.label || "Ayarlar";
  const name = profile?.fullName || user.email?.split("@")[0] || "Kullanıcı";
  async function signOut() {
    const { error } = await createClient().auth.signOut();
    if (error) toast.error("Çıkış yapılamadı, yeniden deneyin.");
    else router.replace("/login");
  }
  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only z-50 rounded bg-primary p-3 text-primary-foreground focus:not-sr-only focus:fixed"
      >
        İçeriğe geç
      </a>
      {mobileOpen && (
        <button
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          aria-label="Menüyü kapat"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        aria-label="Ana menü"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/5 bg-[#172d26] text-[#acbeb5] transition-[width,transform] duration-200 motion-reduce:transition-none",
          collapsed ? "w-20" : "w-60",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        )}
      >
        <div
          className={cn(
            "flex h-20 shrink-0 items-center gap-2 px-6 text-white",
            collapsed && "justify-center px-0",
          )}
        >
          <Compass className="size-7 shrink-0 text-[#8bceae]" />
          {!collapsed && (
            <>
              <span className="text-[23px] font-semibold tracking-tight">
                pusula<span className="text-[#8bceae]">.</span>
              </span>
              <button
                aria-label="Menüyü kapat"
                onClick={() => setMobileOpen(false)}
                className="ml-auto md:hidden"
              >
                <X className="size-4" />
              </button>
            </>
          )}
        </div>
        {!collapsed && (
          <p className="px-7 pt-5 pb-3 text-[9px] font-semibold tracking-[.2em] text-[#7c988a]">
            ÇALIŞMA ALANIM
          </p>
        )}
        <nav className="space-y-1 px-3">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              onClick={() => setMobileOpen(false)}
              aria-current={isActivePage(item.href) ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-lg px-3 text-[13px] transition-colors hover:bg-white/5 hover:text-white",
                isActivePage(item.href) && "bg-[#2c4a3e] text-white",
                collapsed && "justify-center px-0",
              )}
            >
              <item.icon
                className={cn(
                  "size-[18px] shrink-0",
                  isActivePage(item.href) && "text-[#9cd4b8]",
                )}
              />
              {!collapsed && item.label}
              {!collapsed && isActivePage(item.href) && (
                <span className="ml-auto size-1.5 rounded-full bg-[#9cd4b8]" />
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto p-3">
          {!collapsed && (
            <div className="mx-1 mb-6 rounded-xl border border-white/10 p-4">
              <p className="text-xs font-medium text-[#d1e3d8]">
                Küçük adımlar, kalıcı değişim.
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-[#819e8d]">
                Bugün gelecekteki kendin için bir şey yap.
              </p>
              <div className="mt-3 h-px w-8 bg-[#789f87]" />
            </div>
          )}
          <Link
            href="/settings"
            onClick={() => setMobileOpen(false)}
            title="Ayarlar"
            className={cn(
              "flex h-11 items-center gap-3 rounded-lg px-3 text-[13px] hover:bg-white/5",
              pathname === "/settings" && "bg-[#2c4a3e] text-white",
              collapsed && "justify-center px-0",
            )}
          >
            <Settings2 className="size-[18px]" />
            {!collapsed && "Ayarlar"}
          </Link>
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Menüyü genişlet" : "Menüyü daralt"}
            className={cn(
              "hidden h-10 w-full items-center gap-3 px-3 text-xs hover:text-white md:flex",
              collapsed && "justify-center px-0",
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-[18px]" />
            ) : (
              <>
                <PanelLeftClose className="size-[18px]" />
                Menüyü daralt
              </>
            )}
          </button>
        </div>
        <div
          className={cn(
            "flex items-center gap-3 border-t border-white/10 px-5 py-5",
            collapsed && "justify-center px-0",
          )}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#dce8db] text-xs font-semibold text-[#274e3d]">
            {name.slice(0, 2).toLocaleUpperCase("tr")}
          </span>
          {!collapsed && (
            <>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-white">
                  {name}
                </p>
                <p className="mt-1 text-[10px] text-[#819e8d]">Kişisel hesap</p>
              </div>
              <button
                onClick={signOut}
                title="Çıkış yap"
                aria-label="Çıkış yap"
                className="ml-auto p-1 hover:text-white"
              >
                <LogOut className="size-4" />
              </button>
            </>
          )}
        </div>
      </aside>
      <div
        className={cn(
          "transition-[margin] duration-200 motion-reduce:transition-none",
          collapsed ? "md:ml-20" : "md:ml-60",
        )}
      >
        <header className="flex h-[68px] items-center justify-between border-b bg-card px-5 sm:px-8">
          <div className="flex items-center gap-3 text-xs">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => {
                setCollapsed(false);
                setMobileOpen(true);
              }}
              aria-label="Menüyü aç"
            >
              <Menu />
            </Button>
            <span className="hidden text-muted-foreground sm:inline">
              Çalışma alanım
            </span>
            <ChevronRight className="hidden size-3 text-muted-foreground sm:block" />
            <span className="font-medium">{activePage}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-[10px] text-muted-foreground sm:flex">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  error ? "bg-destructive" : "bg-primary",
                )}
              />
              {error ? "Bağlantıyı kontrol et" : "Hesap eşitlemesi"}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Temayı değiştir"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
            >
              {mounted && resolvedTheme === "dark" ? <Sun /> : <Moon />}
            </Button>
            <span className="h-5 w-px bg-border" />
            <Link
              href="/calendar"
              className="flex items-center gap-2 text-xs font-medium"
            >
              <CalendarDays className="size-4 text-muted-foreground" />
              <span className="hidden sm:inline">
                {new Intl.DateTimeFormat("tr-TR", {
                  day: "numeric",
                  month: "long",
                  timeZone: profile?.timeZone || "Europe/Istanbul",
                }).format(new Date())}
              </span>
            </Link>
          </div>
        </header>
        <main
          id="main-content"
          className="mx-auto max-w-[1600px] p-5 sm:p-8 lg:p-10"
        >
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-destructive/20 bg-card p-6"
            >
              <h1 className="font-semibold">Veriler yüklenemedi</h1>
              <p className="mt-2 text-sm text-muted-foreground">{error}</p>
              <Button
                className="mt-4"
                onClick={() => {
                  void refresh();
                }}
              >
                Yeniden dene
              </Button>
            </div>
          ) : loading ? (
            <LoadingState />
          ) : (
            children
          )}
        </main>
        <footer className="mx-5 flex justify-between border-t py-5 text-[10px] text-muted-foreground sm:mx-8 lg:mx-10">
          <span>Pusula · Kendi rotanı çiz.</span>
          <span className="flex items-center gap-1">
            <ChevronLeft className="size-3" />
            Her gün bir adım
            <ChevronRight className="size-3" />
          </span>
        </footer>
      </div>
    </div>
  );
}
