"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div
      role="alert"
      className="mx-auto my-16 max-w-md rounded-xl border bg-card p-8"
    >
      <h1 className="text-xl font-semibold">Sayfa yüklenemedi</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Geçici bir sorun oluştu. Yeniden deneyebilirsin.
      </p>
      <Button onClick={reset} className="mt-5">
        Yeniden dene
      </Button>
    </div>
  );
}
