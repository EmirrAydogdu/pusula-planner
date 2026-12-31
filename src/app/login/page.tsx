"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Compass, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient, isConfigured } from "@/lib/supabase/client";
import { usePlanner } from "@/components/planner-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";
import { SetupScreen } from "@/components/setup";
export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState("");
  const { user, authLoading } = usePlanner();
  const router = useRouter();
  useEffect(() => {
    if (!authLoading && user) router.replace("/");
  }, [authLoading, user, router]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (new URLSearchParams(window.location.search).has("error"))
        setFeedback(
          "Doğrulama bağlantısı geçersiz veya süresi dolmuş. Yeniden deneyin.",
        );
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  if (!isConfigured) return <SetupScreen />;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFeedback("");
    const form = new FormData(event.currentTarget),
      email = String(form.get("email")).trim(),
      password = String(form.get("password"));
    try {
      const supabase = createClient();
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/confirm`,
        });
        if (error) throw error;
        setFeedback(
          "Bu e-posta ile bir hesap varsa şifre yenileme bağlantısı gönderildi.",
        );
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: String(form.get("fullName")).trim() },
            emailRedirectTo: `${window.location.origin}/auth/confirm`,
          },
        });
        if (error) throw error;
        if (data.session) router.replace("/");
        else
          setFeedback(
            "Hesabını etkinleştirmek için e-postandaki doğrulama bağlantısına tıkla.",
          );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        toast.success("Hoş geldin.");
        router.replace("/");
      }
    } catch {
      setFeedback(
        mode === "login"
          ? "Giriş yapılamadı. E-posta, şifre ve e-posta doğrulamasını kontrol et."
          : "İşlem tamamlanamadı. Bağlantını ve Supabase e-posta ayarlarını kontrol et; bir süre sonra tekrar dene.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-[#172d26] p-14 text-white lg:flex">
        <div className="flex items-center gap-2 text-2xl font-semibold">
          <Compass className="size-8 text-[#9cd4b8]" />
          pusula.
        </div>
        <div>
          <p className="mb-5 text-[11px] tracking-[.25em] text-[#9cd4b8]">
            KENDİ ROTANI ÇİZ
          </p>
          <h1 className="max-w-lg text-5xl leading-[1.15] font-medium tracking-tight">
            Büyük hedefler.
            <br />
            <span className="text-[#9cd4b8]">Küçük, kararlı adımlar.</span>
          </h1>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-[#acbeb5]">
            Hayatında yer açmak istediklerini planla. Gününü düzenle, ilerlemeni
            gör ve kendi ritmini bul.
          </p>
          <div className="mt-10 h-px w-16 bg-[#789f87]" />
        </div>
        <span className="text-xs text-[#819e8d]">
          Hedeflerin, takvimin ve sen. Aynı yerde.
        </span>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-2 text-xl font-semibold lg:hidden">
            <Compass className="text-primary" />
            pusula.
          </div>
          <p className="mb-3 text-[10px] font-semibold tracking-[.2em] text-primary">
            KİŞİSEL ALANIN
          </p>
          <h2 className="text-3xl font-semibold tracking-tight">
            {mode === "login"
              ? "Tekrar hoş geldin."
              : mode === "signup"
                ? "Yeni bir başlangıç."
                : "Şifreni yenile."}
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            {mode === "login"
              ? "Kaldığın yerden devam etmek için giriş yap."
              : mode === "signup"
                ? "Kendi yolculuğun için ücretsiz bir hesap oluştur."
                : "E-postana bir yenileme bağlantısı gönderelim."}
          </p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === "signup" && (
              <Field label="Adın">
                <Input
                  name="fullName"
                  required
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Ad Soyad"
                />
              </Field>
            )}
            <Field label="E-posta adresi">
              <Input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="sen@ornek.com"
              />
            </Field>
            {mode !== "reset" && (
              <Field label="Şifre">
                <Input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  placeholder="En az 8 karakter"
                />
              </Field>
            )}
            {mode === "login" && (
              <button
                type="button"
                onClick={() => {
                  setMode("reset");
                  setFeedback("");
                }}
                className="text-xs text-primary hover:underline"
              >
                Şifremi unuttum
              </button>
            )}
            {feedback && (
              <p
                role="status"
                className="rounded-lg border bg-muted/50 p-3 text-sm leading-relaxed"
              >
                {feedback}
              </p>
            )}
            <Button className="w-full" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              {mode === "login"
                ? "Giriş yap"
                : mode === "signup"
                  ? "Hesap oluştur"
                  : "Bağlantı gönder"}
              <ArrowRight className="ml-auto" />
            </Button>
          </form>
          <p className="mt-6 text-center text-xs text-muted-foreground">
            {mode === "login"
              ? "Henüz hesabın yok mu? "
              : "Zaten hesabın var mı? "}
            <button
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setFeedback("");
              }}
              className="font-medium text-primary hover:underline"
            >
              {mode === "login" ? "Hesap oluştur" : "Giriş yap"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
