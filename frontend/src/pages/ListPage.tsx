import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Check, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../lib/api.ts";
import type { Item, ListDetail } from "../lib/types";
import { iconBtn, inputClass } from "../lib/ui.ts";
import ProgressRing from "../components/ProgressRing";

type Filter = "all" | "open" | "done";

function dueInfo(iso: string | null, done: boolean) {
  if (!iso) return null;
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return {
    label: d.toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    overdue: !done && day < today,
  };
}

function AddItemForm({
  pending,
  error,
  onAdd,
}: {
  pending: boolean;
  error?: string;
  onAdd: (vars: { text: string; dueDate?: string }, onDone: () => void) => void;
}) {
  const [text, setText] = useState("");
  const [date, setDate] = useState("");
  const [localError, setLocalError] = useState("");

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return setLocalError("Item text is required");
        setLocalError("");
        onAdd(
          { text: text.trim(), dueDate: date ? new Date(`${date}T12:00:00`).toISOString() : undefined },
          () => {
            setText("");
            setDate("");
          }
        );
      }}
    >
      <div className="flex items-center gap-2 rounded-full bg-white p-2 pl-5 shadow-sm focus-within:ring-2 focus-within:ring-sun/40">
        <input
          className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-ink/40"
          placeholder="Add a new item…"
          aria-label="New item"
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <label className="hidden items-center gap-1 rounded-full bg-page px-3 py-2 text-xs text-ink/60 sm:flex">
          <CalendarDays size={14} />
          <input
            type="date"
            aria-label="Due date (optional)"
            className="bg-transparent outline-none"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          aria-label="Add item"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sun text-teal-deep transition hover:brightness-95 disabled:opacity-60"
        >
          <Plus size={20} />
        </button>
      </div>
      {(localError || error) && <p className="mt-2 pl-5 text-sm text-red-600">{localError || error}</p>}
    </form>
  );
}

function EditField({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (text: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initial);
  const finished = useRef(false);

  const finish = (save: boolean) => {
    if (finished.current) return;
    finished.current = true;
    const t = value.trim();
    if (save && t && t !== initial) onSave(t);
    else onCancel();
  };

  return (
    <input
      autoFocus
      aria-label="Edit item"
      className="w-full rounded-xl border border-sun bg-white px-3 py-1.5 text-sm outline-none"
      value={value}
      maxLength={500}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => finish(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter") finish(true);
        if (e.key === "Escape") finish(false);
      }}
    />
  );
}

function ItemRow({
  item,
  editing,
  onToggle,
  onStartEdit,
  onSave,
  onCancelEdit,
  onDelete,
}: {
  item: Item;
  editing: boolean;
  onToggle: () => void;
  onStartEdit: () => void;
  onSave: (text: string) => void;
  onCancelEdit: () => void;
  onDelete: () => void;
}) {
  const due = dueInfo(item.dueDate, item.done);

  return (
    <li className={`flex items-center gap-3 rounded-2xl p-3 pr-2 shadow-sm transition ${item.done ? "bg-white/60" : "bg-white"}`}>
      <button
        onClick={onToggle}
        aria-pressed={item.done}
        aria-label={item.done ? "Mark as not done" : "Mark as done"}
        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition ${
          item.done ? "border-sun bg-sun text-teal-deep" : "border-teal-deep/30 hover:border-sun"
        }`}
      >
        {item.done && <Check size={15} strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1">
        {editing ? (
          <EditField initial={item.text} onSave={onSave} onCancel={onCancelEdit} />
        ) : (
          <>
            <p className={`break-words text-sm ${item.done ? "text-ink/40 line-through" : "font-medium"}`}>
              {item.text}
            </p>
            {due && (
              <span
                className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  due.overdue ? "bg-red-50 text-red-600" : "bg-page text-ink/60"
                }`}
              >
                <CalendarDays size={11} />
                {due.overdue ? `Overdue · ${due.label}` : due.label}
              </span>
            )}
          </>
        )}
      </div>

      {!editing && (
        <div className="flex shrink-0 gap-0.5">
          <button aria-label="Edit item" className={`${iconBtn} text-teal-deep/60 hover:bg-teal-deep/10`} onClick={onStartEdit}>
            <Pencil size={15} />
          </button>
          <button aria-label="Delete item" className={`${iconBtn} text-red-500/70 hover:bg-red-500/10`} onClick={onDelete}>
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </li>
  );
}

export default function ListPage() {
  const { id = "" } = useParams();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);

  const { data: list, isLoading, error } = useQuery({
    queryKey: ["list", id],
    queryFn: () => api.get<ListDetail>(`/lists/${id}`),
    retry: false,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["list", id] });
    queryClient.invalidateQueries({ queryKey: ["lists"] });
  };

  const addItem = useMutation({
    mutationFn: (v: { text: string; dueDate?: string }) => api.post<Item>(`/lists/${id}/items`, v),
    onSuccess: refresh,
  });

  const updateItem = useMutation({
    mutationFn: (v: { itemId: string; body: Partial<Pick<Item, "text" | "done">> }) =>
      api.patch<Item>(`/items/${v.itemId}`, v.body),
    onMutate: async (v) => {
      await queryClient.cancelQueries({ queryKey: ["list", id] });
      const previous = queryClient.getQueryData<ListDetail>(["list", id]);
      queryClient.setQueryData<ListDetail>(
        ["list", id],
        (old) => old && { ...old, items: old.items.map((i) => (i.id === v.itemId ? { ...i, ...v.body } : i)) }
      );
      return { previous };
    },
    onError: (_err, _v, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(["list", id], ctx.previous);
    },
    onSettled: refresh,
  });

  const deleteItem = useMutation({
    mutationFn: (itemId: string) => api.del(`/items/${itemId}`),
    onSuccess: refresh,
  });

  // Open items first, then done; oldest first inside each group
  const items = [...(list?.items ?? [])].sort(
    (a, b) => Number(a.done) - Number(b.done) || a.createdAt.localeCompare(b.createdAt)
  );
  const total = items.length;
  const open = items.filter((i) => !i.done).length;
  const done = total - open;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  const visible = filter === "open" ? items.filter((i) => !i.done) : filter === "done" ? items.filter((i) => i.done) : items;

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: total },
    { key: "open", label: "Open", count: open },
    { key: "done", label: "Done", count: done },
  ];

  if (isLoading) return <p className="text-sm text-ink/60">Loading list…</p>;

  if (error || !list) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center shadow-sm">
        <p className="font-semibold">List not found</p>
        <p className="mt-1 text-sm text-ink/60">It may have been deleted, or it isn't yours.</p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-teal-deep underline">
          Back to your lists
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link to="/" className="mb-4 inline-flex items-center gap-1 text-sm text-ink/60 hover:text-ink">
        <ArrowLeft size={16} /> All lists
      </Link>

      {/* Header */}
      <section className="relative overflow-hidden rounded-[2rem] bg-teal-deep p-6 text-white md:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full border-[20px] border-white/5" />
        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-semibold md:text-3xl">{list.name}</h1>
            <p className="mt-1 text-sm text-white/60">
              {open} open · {done} done
            </p>
          </div>
          <ProgressRing percent={percent} size={88} stroke={9} />
        </div>
      </section>

      {/* Add bar */}
      <div className="mt-5">
        <AddItemForm
          pending={addItem.isPending}
          error={addItem.error?.message}
          onAdd={(vars, onDone) => addItem.mutate(vars, { onSuccess: onDone })}
        />
      </div>

      {/* Filter tabs */}
      <div className="mt-6 inline-flex rounded-full bg-white p-1 shadow-sm">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            aria-pressed={filter === t.key}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              filter === t.key ? "bg-teal-deep text-white" : "text-ink/60 hover:text-ink"
            }`}
          >
            {t.label} <span className="opacity-60">{t.count}</span>
          </button>
        ))}
      </div>

      {/* Items */}
      {visible.length === 0 ? (
        <div className="mt-4 rounded-3xl border-2 border-dashed border-teal-deep/20 p-10 text-center">
          <p className="font-medium">
            {total === 0 ? "Nothing here yet" : filter === "open" ? "No open items" : "No completed items"}
          </p>
          <p className="mt-1 text-sm text-ink/60">
            {total === 0 ? "Add your first item above." : "Switch the tab to see the rest."}
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {visible.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              editing={editingId === item.id}
              onToggle={() => updateItem.mutate({ itemId: item.id, body: { done: !item.done } })}
              onStartEdit={() => setEditingId(item.id)}
              onSave={(text) => {
                updateItem.mutate({ itemId: item.id, body: { text } });
                setEditingId(null);
              }}
              onCancelEdit={() => setEditingId(null)}
              onDelete={() => deleteItem.mutate(item.id)}
            />
          ))}
        </ul>
      )}

      {(updateItem.error || deleteItem.error) && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          Something went wrong. Your change was not saved.
        </p>
      )}
    </div>
  );
}