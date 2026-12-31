"use client";
import {
  createContext,
  useContext,
  useId,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
const FieldIdContext = createContext<string | undefined>(undefined);
const fieldClass =
  "w-full min-w-0 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring disabled:opacity-50";
export function Input({ className, ...props }: ComponentProps<"input">) {
  const fieldId = useContext(FieldIdContext);
  return (
    <input
      id={fieldId}
      className={cn(fieldClass, "h-10", className)}
      {...props}
    />
  );
}
export function Select({
  className,
  children,
  ...props
}: ComponentProps<"select">) {
  const fieldId = useContext(FieldIdContext);
  return (
    <select
      id={fieldId}
      className={cn(fieldClass, "h-10", className)}
      {...props}
    >
      {children}
    </select>
  );
}
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  const fieldId = useContext(FieldIdContext);
  return (
    <textarea
      id={fieldId}
      className={cn(fieldClass, "min-h-20 resize-y", className)}
      {...props}
    />
  );
}
export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const fieldId = useId();
  return (
    <div
      className={cn(
        "grid min-w-0 gap-1.5 text-xs font-medium text-muted-foreground",
        className,
      )}
    >
      <label htmlFor={fieldId}>{label}</label>
      <FieldIdContext.Provider value={fieldId}>
        {children}
      </FieldIdContext.Provider>
    </div>
  );
}
