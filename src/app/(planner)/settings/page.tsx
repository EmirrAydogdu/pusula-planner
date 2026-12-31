"use client";
import { useState, type FormEvent } from "react";
import { useTheme } from "next-themes";
import { KeyRound, Laptop, Loader2, Moon, Save, Sun } from "lucide-react";
import { toast } from "sonner";
import { usePlanner } from "@/components/planner-provider";
import { PageHeader, SectionTitle } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/fields";
import { createClient } from "@/lib/supabase/client";
export default function SettingsPage() {
  const { profile, user, saveProfile } = usePlanner(),
    { theme, setTheme } = useTheme();
  const [busy, setBusy] = useState(false),
    [passwordBusy, setPasswordBusy] = useState(false);
  if (!profile) return null;
  const zones = [
    ...new Set([
      profile.timeZone,
      "Europe/Istanbul",
      "UTC",
      ...Intl.supportedValuesOf("timeZone"),
    ]),
  ];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    await saveProfile({
      ...profile,
      fullName: String(form.get("fullName")),
      timeZone: String(form.get("timeZone")),
      weekStartsOn: Number(form.get("weekStartsOn")),
    });
    setBusy(false);
  }
  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget,
      form = new FormData(formElement);
    const password = String(form.get("password"));
    if (password !== form.get("passwordAgain")) {
      toast.error("Şifreler eşleşmiyor.");
      return;
    }
    setPasswordBusy(true);
    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) throw error;
      toast.success("Şifren güncellendi.");
      formElement.reset();
    } catch {
      toast.error(
        "Şifre güncellenemedi. Tekrar giriş yapıp yeniden dene. Önceki şifrenden farklı bir şifre seç.",
      );
    } finally {
      setPasswordBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="SANA GÖRE BİR ALAN"
        title="Ayarlar"
        description="Hesabını ve planlama tercihlerini düzenle."
      />
      <div className="grid max-w-4xl gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          <form
            onSubmit={submit}
            className="space-y-5 rounded-xl border bg-card p-6"
          >
            <SectionTitle>Profil ve zaman</SectionTitle>
            <Field label="Ad Soyad">
              <Input
                name="fullName"
                required
                maxLength={100}
                defaultValue={profile.fullName}
                autoComplete="name"
              />
            </Field>
            <Field label="E-posta">
              <Input disabled value={user?.email || ""} />
            </Field>
            <Field label="Saat dilimi">
              <Select name="timeZone" defaultValue={profile.timeZone}>
                {zones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </Select>
            </Field>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Saatli görevler seçtiğin saat diliminde gösterilir. Saat dilimini
              değiştirmek kayıtlı görevlerin gerçek zamanını değiştirmez. Tüm
              gün görevlerinin takvim günü sabit kalır.
            </p>
            <Field label="Haftanın ilk günü">
              <Select name="weekStartsOn" defaultValue={profile.weekStartsOn}>
                <option value="1">Pazartesi</option>
                <option value="0">Pazar</option>
              </Select>
            </Field>
            <Button disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <Save />}
              Değişiklikleri kaydet
            </Button>
          </form>
          <form
            onSubmit={updatePassword}
            className="space-y-4 rounded-xl border bg-card p-6"
          >
            <SectionTitle>Şifreyi değiştir</SectionTitle>
            <Field label="Yeni şifre">
              <Input
                name="password"
                type="password"
                minLength={8}
                required
                autoComplete="new-password"
                placeholder="En az 8 karakter"
              />
            </Field>
            <Field label="Yeni şifre (tekrar)">
              <Input
                name="passwordAgain"
                type="password"
                minLength={8}
                required
                autoComplete="new-password"
              />
            </Field>
            <Button variant="outline" disabled={passwordBusy}>
              {passwordBusy ? (
                <Loader2 className="animate-spin" />
              ) : (
                <KeyRound />
              )}
              Şifreyi güncelle
            </Button>
          </form>
        </div>
        <section className="h-fit rounded-xl border bg-card p-6">
          <SectionTitle>Görünüm</SectionTitle>
          <p className="mb-5 text-xs text-muted-foreground">
            Sana en rahat gelen görünümü seç.
          </p>
          <div className="space-y-2">
            {[
              { value: "light", label: "Açık tema", icon: Sun },
              { value: "dark", label: "Koyu tema", icon: Moon },
              { value: "system", label: "Sistem tercihi", icon: Laptop },
            ].map((item) => (
              <Button
                key={item.value}
                className="w-full justify-start"
                variant={theme === item.value ? "default" : "outline"}
                onClick={() => setTheme(item.value)}
              >
                <item.icon />
                {item.label}
              </Button>
            ))}
          </div>
          <p className="mt-5 text-[10px] leading-relaxed text-muted-foreground">
            Tema tercihi bu tarayıcıda saklanır. Hedeflerin, görevlerin ve
            profilin Supabase hesabında tutulur.
          </p>
        </section>
      </div>
    </>
  );
}
