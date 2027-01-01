"use client";
import {
  createContext,
  useContext,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Loader2, Trash2 } from "lucide-react";
import { usePlanner } from "./planner-provider";
import { Button } from "./ui/button";
import { Dialog } from "./ui/dialog";
import { DeleteDialog } from "./ui/alert-dialog";
import { Field, Input, Select, Textarea } from "./ui/fields";
import { categoryIcons } from "./shared";
import {
  goalTypeLabels,
  priorityLabels,
  statusLabels,
  type Category,
  type Goal,
  type Task,
  type GoalType,
} from "@/lib/types";
import { inputDate, toTimestamp } from "@/lib/planner";

type Editor =
  | { kind: "category"; value: Partial<Category> }
  | { kind: "goal"; value: Partial<Goal> }
  | { kind: "task"; value: Partial<Task> };
type EditorContextValue = {
  openCategory: (value?: Partial<Category>) => void;
  openGoal: (value?: Partial<Goal>) => void;
  openTask: (value?: Partial<Task>) => void;
  deleteRecord: (table: "categories" | "goals" | "tasks", id: string) => void;
};
const EditorContext = createContext<EditorContextValue | null>(null);
export function useEditor() {
  const context = useContext(EditorContext);
  if (!context) throw new Error("EditorProvider is required");
  return context;
}
export function EditorProvider({ children }: { children: ReactNode }) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<{
    table: "categories" | "goals" | "tasks";
    id: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const { remove } = usePlanner();
  function deleteRecord(table: "categories" | "goals" | "tasks", id: string) {
    setEditor(null);
    setDeleting({ table, id });
  }
  return (
    <EditorContext.Provider
      value={{
        openCategory: (value = {}) => setEditor({ kind: "category", value }),
        openGoal: (value = {}) => setEditor({ kind: "goal", value }),
        openTask: (value = {}) => setEditor({ kind: "task", value }),
        deleteRecord,
      }}
    >
      {children}
      <Dialog
        open={Boolean(editor)}
        onOpenChange={(open) => {
          if (!open && !busy) setEditor(null);
        }}
        description={
          editor?.kind === "task"
            ? editor.value.parentTaskId
              ? "Bu görevin altına yeni bir adım ekle."
              : "Önce ana görevini oluştur. Alt adımları görev ekranından ekleyebilirsin."
            : undefined
        }
        title={
          editor
            ? `${editor.value.id ? "Düzenle" : "Yeni"} · ${{ category: "Kategori", goal: "Hedef", task: "Görev" }[editor.kind]}`
            : "Kayıt"
        }
      >
        {editor && (
          <EditorForm
            key={`${editor.kind}-${editor.value.id || "new"}`}
            editor={editor}
            close={() => setEditor(null)}
            busy={busy}
            setBusy={setBusy}
            onDelete={() => {
              if (editor.value.id)
                deleteRecord(
                  editor.kind === "category"
                    ? "categories"
                    : editor.kind === "goal"
                      ? "goals"
                      : "tasks",
                  editor.value.id,
                );
            }}
          />
        )}
      </Dialog>
      <DeleteDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && !busy) setDeleting(null);
        }}
        busy={busy}
        description={
          deleting?.table === "goals"
            ? "Bu hedef, alt hedefleri ve tüm bağlı görevleri kalıcı olarak silinir. Bu işlem geri alınamaz."
            : deleting?.table === "tasks"
              ? "Bu görev ve varsa tüm alt görevleri kalıcı olarak silinir. Bu işlem geri alınamaz."
              : "Kategori silinir. Bu kategoriye bağlı hedefler ve görevler korunur, kategorisiz olarak görünür."
        }
        onConfirm={async () => {
          if (!deleting) return;
          setBusy(true);
          const ok = await remove(deleting.table, deleting.id);
          setBusy(false);
          if (ok) setDeleting(null);
        }}
      />
    </EditorContext.Provider>
  );
}
function EditorForm({
  editor,
  close,
  busy,
  setBusy,
  onDelete,
}: {
  editor: Editor;
  close: () => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
  onDelete: () => void;
}) {
  const {
    categories,
    goals,
    tasks,
    profile,
    saveCategory,
    saveGoal,
    saveTask,
  } = usePlanner();
  const [goalType, setGoalType] = useState<GoalType>(
    editor.kind === "goal" ? editor.value.type || "completion" : "completion",
  );
  const [allDay, setAllDay] = useState(
    editor.kind === "task" ? (editor.value.allDay ?? true) : true,
  );
  const [selectedGoal, setSelectedGoal] = useState(
    editor.kind === "task" ? editor.value.goalId || "" : "",
  );
  const [selectedParent, setSelectedParent] = useState(
    editor.kind === "task" ? editor.value.parentTaskId || "" : "",
  );
  const [color, setColor] = useState(
    editor.kind === "category" ? editor.value.color || "#22765c" : "#22765c",
  );
  const timeZone = profile?.timeZone || "Europe/Istanbul";
  const [startsAtInput, setStartsAtInput] = useState(() =>
    inputDate(
      editor.kind === "task" ? editor.value.startsAt || null : null,
      timeZone,
      allDay,
    ),
  );
  const [endsAtInput, setEndsAtInput] = useState(() =>
    inputDate(
      editor.kind === "task" ? editor.value.endsAt || null : null,
      timeZone,
      allDay,
    ),
  );
  const record = editor.value;
  function descendants(
    id: string,
    collection: { id: string; parentId: string | null }[],
  ): string[] {
    const children = collection.filter((item) => item.parentId === id);
    return children.flatMap((item) => [
      item.id,
      ...descendants(item.id, collection),
    ]);
  }
  const forbiddenGoals =
    editor.kind === "goal" && record.id
      ? [
          record.id,
          ...descendants(
            record.id,
            goals.map((g) => ({ id: g.id, parentId: g.parentGoalId })),
          ),
        ]
      : [];
  const forbiddenTasks =
    editor.kind === "task" && record.id
      ? [
          record.id,
          ...descendants(
            record.id,
            tasks.map((t) => ({ id: t.id, parentId: t.parentTaskId })),
          ),
        ]
      : [];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget),
      text = (name: string) => String(form.get(name) ?? ""),
      nullable = (name: string) => text(name) || null;
    setBusy(true);
    let ok = false;
    try {
      if (editor.kind === "category")
        ok = await saveCategory({
          ...editor.value,
          name: text("name"),
          color,
          icon: text("icon"),
          description: text("description"),
          isArchived: form.has("isArchived"),
        });
      if (editor.kind === "goal")
        ok = await saveGoal({
          ...editor.value,
          title: text("title"),
          description: text("description"),
          categoryId: nullable("categoryId"),
          parentGoalId: nullable("parentGoalId"),
          startsOn: nullable("startsOn"),
          endsOn: nullable("endsOn"),
          priority: text("priority") as Goal["priority"],
          status: text("status") as Goal["status"],
          type: goalType,
          startValue: Number(text("startValue")),
          currentValue: Number(text("currentValue")),
          targetValue:
            goalType === "numeric" ? Number(text("targetValue")) : 100,
          unit: text("unit"),
        });
      if (editor.kind === "task")
        ok = await saveTask({
          ...editor.value,
          title: text("title"),
          description: text("description"),
          categoryId: nullable("categoryId"),
          goalId: selectedGoal || null,
          parentTaskId: selectedParent || null,
          startsAt: toTimestamp(text("startsAt"), timeZone, allDay),
          endsAt: toTimestamp(text("endsAt"), timeZone, allDay),
          allDay,
          priority: text("priority") as Task["priority"],
          status: text("status") as Task["status"],
          targetValue: text("targetValue") ? Number(text("targetValue")) : null,
          position:
            editor.value.position ??
            tasks.filter(
              (t) =>
                (t.goalId || "") === selectedGoal &&
                (t.parentTaskId || "") === selectedParent,
            ).length,
        });
    } finally {
      setBusy(false);
    }
    if (ok) close();
  }
  const categoryValue =
    editor.kind !== "category" ? editor.value.categoryId : null;
  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        <Field
          label={editor.kind === "category" ? "Kategori adı *" : "Başlık *"}
        >
          <Input
            name={editor.kind === "category" ? "name" : "title"}
            defaultValue={
              editor.kind === "category"
                ? editor.value.name
                : editor.value.title
            }
            required
            maxLength={200}
            autoFocus
            placeholder={
              editor.kind === "category"
                ? "Örn. Kişisel gelişim"
                : "Neyi gerçekleştirmek istiyorsun?"
            }
          />
        </Field>
        <Field label="Açıklama">
          <Textarea
            name="description"
            defaultValue={record.description}
            maxLength={5000}
            placeholder="İstersen birkaç ayrıntı ekle…"
          />
        </Field>
        {editor.kind === "category" ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Renk">
                <div className="flex items-center gap-2">
                  <Input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-12 p-1"
                  />
                  <span className="text-xs">{color}</span>
                </div>
              </Field>
              <Field label="İkon">
                <Select
                  name="icon"
                  defaultValue={editor.value.icon || "target"}
                >
                  {Object.keys(categoryIcons).map((key) => (
                    <option key={key} value={key}>
                      {
                        {
                          target: "Hedef",
                          wallet: "Cüzdan",
                          heart: "Kalp",
                          briefcase: "İş",
                          book: "Kitap",
                          dumbbell: "Spor",
                          users: "Sosyal",
                          leaf: "Doğa",
                          sparkles: "Yıldız",
                          graduation: "Eğitim",
                          savings: "Birikim",
                          coffee: "Kahve",
                          palette: "Sanat",
                        }[key]
                      }
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                name="isArchived"
                type="checkbox"
                defaultChecked={editor.value.isArchived}
                className="size-4 accent-primary"
              />
              Kategoriyi arşivle
            </label>
            <p className="text-xs text-muted-foreground">
              Arşivlenen kategoriler mevcut kayıtlarda kalır, yeni kayıtlarda
              seçilmez.
            </p>
          </>
        ) : (
          <>
            <Field label="Kategori">
              <Select name="categoryId" defaultValue={categoryValue || ""}>
                <option value="">Kategorisiz</option>
                {categories
                  .filter((c) => !c.isArchived || c.id === categoryValue)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.isArchived ? " (Arşiv)" : ""}
                    </option>
                  ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Öncelik">
                <Select
                  name="priority"
                  defaultValue={editor.value.priority || "medium"}
                >
                  {Object.entries(priorityLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Durum">
                <Select
                  name="status"
                  defaultValue={editor.value.status || "pending"}
                >
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {editor.kind === "goal" ? (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Başlangıç tarihi">
                    <Input
                      type="date"
                      name="startsOn"
                      defaultValue={editor.value.startsOn || ""}
                    />
                  </Field>
                  <Field label="Bitiş tarihi">
                    <Input
                      type="date"
                      name="endsOn"
                      defaultValue={editor.value.endsOn || ""}
                    />
                  </Field>
                </div>
                <Field label="Üst hedef (isteğe bağlı)">
                  <Select
                    name="parentGoalId"
                    defaultValue={editor.value.parentGoalId || ""}
                  >
                    <option value="">Bağımsız hedef</option>
                    {goals
                      .filter((g) => !forbiddenGoals.includes(g.id))
                      .map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.title}
                        </option>
                      ))}
                  </Select>
                </Field>
                <Field label="Hedef türü">
                  <Select
                    value={goalType}
                    onChange={(e) => setGoalType(e.target.value as GoalType)}
                  >
                    {Object.entries(goalTypeLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>
                {goalType === "numeric" && (
                  <>
                    <div className="grid grid-cols-3 gap-3">
                      <Field label="Başlangıç değeri">
                        <Input
                          name="startValue"
                          type="number"
                          step="any"
                          required
                          defaultValue={editor.value.startValue ?? 0}
                        />
                      </Field>
                      <Field label="Mevcut değer">
                        <Input
                          name="currentValue"
                          type="number"
                          step="any"
                          required
                          defaultValue={editor.value.currentValue ?? 0}
                        />
                      </Field>
                      <Field label="Hedef değer">
                        <Input
                          name="targetValue"
                          type="number"
                          step="any"
                          required
                          defaultValue={editor.value.targetValue ?? 100}
                        />
                      </Field>
                    </div>
                    <Field label="Ölçü birimi">
                      <Input
                        name="unit"
                        defaultValue={editor.value.unit}
                        maxLength={40}
                        placeholder="TL, kitap, km…"
                      />
                    </Field>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      İlerleme, mevcut değer üzerinden hesaplanır. Ara
                      hedeflerdeki kümülatif değerler birbirine eklenmez.
                    </p>
                  </>
                )}
                {goalType === "tasks" && (
                  <p className="rounded-lg bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
                    Doğrudan bağlı görevler ve alt hedefler eşit ağırlıktadır.
                    İptal edilenler hesaplamaya katılmaz; iç içe görevler iki
                    kez sayılmaz.
                  </p>
                )}
              </>
            ) : (
              <>
                <Field label="Bağlı hedef">
                  <Select
                    value={selectedGoal}
                    disabled={Boolean(
                      editor.value.id &&
                      tasks.some((t) => t.parentTaskId === editor.value.id),
                    )}
                    onChange={(e) => {
                      setSelectedGoal(e.target.value);
                      setSelectedParent("");
                    }}
                  >
                    <option value="">Bağımsız görev</option>
                    {goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </Select>
                </Field>
                {editor.value.id &&
                  tasks.some((t) => t.parentTaskId === editor.value.id) && (
                    <p className="text-xs text-muted-foreground">
                      Hedefini değiştirmek için önce alt görevleri başka bir üst
                      göreve taşıyın.
                    </p>
                  )}
                {editor.value.id && (
                  <Field label="Üst görev (isteğe bağlı)">
                    <Select
                      value={selectedParent}
                      onChange={(e) => setSelectedParent(e.target.value)}
                    >
                      <option value="">Üst görev yok</option>
                      {tasks
                        .filter(
                          (t) =>
                            (t.goalId || "") === selectedGoal &&
                            !forbiddenTasks.includes(t.id),
                        )
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                    </Select>
                  </Field>
                )}
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={allDay}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setStartsAtInput((value) =>
                        value
                          ? checked
                            ? value.slice(0, 10)
                            : `${value.slice(0, 10)}T09:00`
                          : "",
                      );
                      setEndsAtInput((value) =>
                        value
                          ? checked
                            ? value.slice(0, 10)
                            : `${value.slice(0, 10)}T10:00`
                          : "",
                      );
                      setAllDay(checked);
                    }}
                    className="size-4 accent-primary"
                  />
                  Tüm gün
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Başlangıç (isteğe bağlı)">
                    <Input
                      type={allDay ? "date" : "datetime-local"}
                      name="startsAt"
                      value={startsAtInput}
                      onChange={(event) => setStartsAtInput(event.target.value)}
                    />
                  </Field>
                  <Field label="Bitiş (isteğe bağlı)">
                    <Input
                      type={allDay ? "date" : "datetime-local"}
                      name="endsAt"
                      value={endsAtInput}
                      onChange={(event) => setEndsAtInput(event.target.value)}
                    />
                  </Field>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Saat dilimi: {timeZone}. Tüm gün bitiş tarihi dahildir.
                  Tarihleri boş bırakabilirsin.
                </p>
                {(editor.value.parentTaskId ||
                  editor.value.goalId ||
                  editor.value.id) && (
                  <Field label="Ara hedef değeri (isteğe bağlı)">
                    <Input
                      name="targetValue"
                      type="number"
                      step="any"
                      min="0"
                      defaultValue={editor.value.targetValue ?? ""}
                      placeholder="Örn. bu tarihe kadar toplam 20.000"
                    />
                  </Field>
                )}
              </>
            )}
          </>
        )}
        <div className="flex items-center justify-between gap-2 border-t pt-5">
          {record.id ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive"
              onClick={onDelete}
            >
              <Trash2 />
              Sil
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={close}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}Kaydet
            </Button>
          </div>
        </div>
      </fieldset>
    </form>
  );
}
