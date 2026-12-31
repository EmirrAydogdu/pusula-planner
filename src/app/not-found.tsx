import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <Compass className="size-10 text-primary" />
      <h1 className="text-2xl font-semibold">Bu rota bulunamadı.</h1>
      <p className="text-sm text-muted-foreground">
        Aradığın sayfa taşınmış olabilir.
      </p>
      <Button asChild>
        <Link href="/">Genel bakışa dön</Link>
      </Button>
    </div>
  );
}
