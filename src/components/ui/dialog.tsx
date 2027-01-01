"use client";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed bottom-3 left-1/2 z-50 max-h-[88dvh] w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 overflow-y-auto rounded-[28px] border border-border/60 bg-card/95 p-6 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2">
          <div aria-hidden="true" className="mx-auto -mt-2 mb-4 h-1 w-9 rounded-full bg-muted-foreground/25 sm:hidden" />
          <DialogPrimitive.Title className="pr-8 text-xl font-semibold tracking-tight">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description
            className={
              description ? "mt-1 text-sm text-muted-foreground" : "sr-only"
            }
          >
            {description || "Alanları doldurup değişikliklerinizi kaydedin."}
          </DialogPrimitive.Description>
          <DialogPrimitive.Close
            aria-label="Pencereyi kapat"
            className="absolute top-5 right-5 rounded-md p-1 text-muted-foreground hover:bg-muted focus-visible:ring-2"
          >
            <X className="size-5" />
          </DialogPrimitive.Close>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
