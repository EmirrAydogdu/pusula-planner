import { ArrowRight, Check, Compass, Database, Terminal } from "lucide-react";
import Link from "next/link";
import { Button } from "./ui/button";
export function SetupScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-5">
      <div className="w-full max-w-2xl">
        <div className="mb-10 flex items-center gap-2 text-lg font-semibold">
          <Compass className="size-7 text-primary" />
          pusula
          <span className="ml-1 rounded border px-2 py-0.5 text-[10px] font-normal tracking-widest text-muted-foreground">
            KİŞİSEL ALANIN
          </span>
        </div>
        <p className="mb-3 text-xs font-semibold tracking-[.2em] text-primary">
          BİR SONRAKİ ADIMIN İÇİN
        </p>
        <h1 className="text-4xl font-semibold leading-tight tracking-tight">
          Planların için
          <br />
          bir yer hazır.
        </h1>
        <p className="mt-4 max-w-lg leading-relaxed text-muted-foreground">
          Hedeflerini, görevlerini ve takvimini tek bir yerde yönet. Verilerini
          cihazların arasında eşitlemek için önce Supabase projenle bağlantıyı
          tamamla.
        </p>
        <div className="mt-8 overflow-hidden rounded-2xl border bg-card">
          <div className="flex items-center gap-3 border-b p-5">
            <Database className="size-5 text-primary" />
            <div>
              <h2 className="font-semibold">
                Veritabanı bağlantısı bekleniyor
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Kurulum için üç kısa adım
              </p>
            </div>
          </div>
          <ol className="space-y-5 p-5 text-sm">
            <li className="flex gap-3">
              <span className="step">1</span>
              <div>
                Supabase’de bir proje oluştur.
                <p className="mt-1 text-xs text-muted-foreground">
                  SQL Editor’da migration dosyasını çalıştır.
                </p>
                <code className="mt-2 block break-all text-xs">
                  supabase/migrations/202701010001_planner.sql
                </code>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="step">2</span>
              <div>
                <code>.env.example</code> dosyasını <code>.env.local</code>{" "}
                olarak kopyala.
                <p className="mt-1 text-xs text-muted-foreground">
                  Proje URL’sini ve publishable key değerini ekle.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="step">3</span>
              <div>
                Geliştirme sunucusunu yeniden başlat.
                <code className="mt-2 flex items-center gap-2 text-xs">
                  <Terminal className="size-3" />
                  npm run dev
                </code>
              </div>
            </li>
          </ol>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Check className="size-3.5 text-primary" />
            Kullanıcıya özel veri alanı
          </span>
          <Button variant="ghost" size="sm" asChild>
            <Link
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
            >
              Supabase’i aç
              <ArrowRight />
            </Link>
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Ayrıntılı kurulum ve yayınlama: proje klasöründeki README.md
        </p>
      </div>
    </div>
  );
}
