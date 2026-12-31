import { z } from "zod";
const optionalId = z.uuid().nullable();
const status = z.enum(["pending", "in_progress", "completed", "cancelled"]);
const priority = z.enum(["low", "medium", "high"]);
const title = z
  .string()
  .trim()
  .min(1, "Başlık zorunludur.")
  .max(200, "Başlık en fazla 200 karakter olabilir.");
const description = z
  .string()
  .max(5000, "Açıklama en fazla 5000 karakter olabilir.");
export const categorySchema = z.object({
  name: title,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Geçerli bir renk seçin."),
  icon: z.string().min(1).max(40),
  description,
  isArchived: z.boolean(),
});
export const goalSchema = z
  .object({
    title,
    description,
    categoryId: optionalId,
    parentGoalId: optionalId,
    startsOn: z.iso.date().nullable(),
    endsOn: z.iso.date().nullable(),
    priority,
    status,
    type: z.enum(["completion", "numeric", "tasks"]),
    startValue: z.number().finite(),
    currentValue: z.number().finite(),
    targetValue: z.number().finite(),
    unit: z.string().max(40),
  })
  .superRefine((g, ctx) => {
    if (g.startsOn && g.endsOn && g.endsOn < g.startsOn)
      ctx.addIssue({
        code: "custom",
        message: "Bitiş tarihi başlangıçtan önce olamaz.",
      });
    if (g.type === "numeric" && g.targetValue <= g.startValue)
      ctx.addIssue({
        code: "custom",
        message: "Hedef değer başlangıç değerinden büyük olmalı.",
      });
    if (g.type === "numeric" && g.currentValue < g.startValue)
      ctx.addIssue({
        code: "custom",
        message: "Mevcut değer başlangıç değerinden küçük olamaz.",
      });
  });
export const taskSchema = z
  .object({
    title,
    description,
    categoryId: optionalId,
    goalId: optionalId,
    parentTaskId: optionalId,
    startsAt: z.iso.datetime().nullable(),
    endsAt: z.iso.datetime().nullable(),
    allDay: z.boolean(),
    priority,
    status,
    targetValue: z.number().finite().nonnegative().nullable(),
    position: z.number().int().nonnegative(),
  })
  .superRefine((t, ctx) => {
    if (t.startsAt && t.endsAt && t.endsAt < t.startsAt)
      ctx.addIssue({
        code: "custom",
        message: "Bitiş tarihi başlangıçtan önce olamaz.",
      });
  });
export const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Adınızı girin.").max(100),
  timeZone: z.string().refine((value) => {
    try {
      new Intl.DateTimeFormat("tr", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, "Geçerli bir saat dilimi seçin."),
  weekStartsOn: z.number().int().min(0).max(1),
});
