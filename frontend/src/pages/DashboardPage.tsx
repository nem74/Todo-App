import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../lib/api.ts";
import type { ListSummary } from "../lib/types";
import { dangerBtn, iconBtn, inputClass, primaryBtn, secondaryBtn } from "../lib/ui";
import { useAuth } from "../context/AuthContext.tsx";
import Modal from "../components/Modal.tsx";
import ProgressRing from "../components/ProgressRing";

type DialogState =
  | { type: "create" }
  | { type: "rename"; list: ListSummary }
  | { type: "delete"; list: ListSummary }
  | null;

const variants = [
  {
    card: "bg-white",
    title: "text-ink",
    sub: "text-ink/60",
    icon: "bg-peach text-teal-deep",
    track: "bg-teal-deep/10",
    bar: "bg-sun",
    action: "text-teal-deep/60 hover:bg-teal-deep/10",
  },
  {
    card: "bg-peach",
    title: "text-ink",
    sub: "text-ink/60",
    icon: "bg-white/70 text-teal-deep",
    track: "bg-teal-deep/10",
    bar: "bg-teal-deep",
    action: "text-teal-deep/60 hover:bg-teal-deep/10",
  },
  {
    card: "bg-teal-deep",
    title: "text-white",
    sub: "text-white/60",
    icon: "bg-white/10 text-sun",
    track: "bg-white/15",
    bar: "bg-sun",
    action: "text-white/60 hover:bg-white/10",
  },
  {
    card: "bg-cream",
    title: "text-ink",
    sub: "text-ink/60",
    icon: "bg-white/70 text-teal-deep",
    track: "bg-sun/25",
    bar: "bg-sun",
    action: "text-teal-deep/60 hover:bg-teal-deep/10",
  },
];

function firstName(email?: string) {
  const raw = (email ?? "").split("@")[0].split(/[._-]/)[0].replace(/\d+/g, "");
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : "there";
}

function NameForm({
  initial = "",
  submitLabel,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  initial?: string;
  submitLabel: string;
  pending: boolean;
  error?: string;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial);
  const [localError, setLocalError] = useState("");

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return setLocalError("List name is required");
        setLocalError("");
        onSubmit(name.trim());
      }}
    >
      <input
        autoFocus
        className={inputClass}
        placeholder="e.g. Groceries"
        value={name}
        maxLength={100}
        onChange={(e) => setName(e.target.value)}
        aria-label="List name"
      />
      {(localError || error) && <p className="mt-2 text-sm text-red-600">{localError || error}</p>}
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className={secondaryBtn} onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className={primaryBtn} disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  // The sidebar / mobile "+" button navigates to /?new=1 to open the create dialog
  useEffect(() => {
    if (searchParams.get("new")) {
      setDialog({ type: "create" });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data: lists, isLoading, error } = useQuery({
    queryKey: ["lists"],
    queryFn: () => api.get<ListSummary[]>("/lists"),
  });

  const createList = useMutation({
    mutationFn: (name: string) => api.post<ListSummary>("/lists", { name }),
    onSuccess: () => finish(),
  });
  const renameList = useMutation({
    mutationFn: (v: { id: string; name: string }) => api.patch(`/lists/${v.id}`, { name: v.name }),
    onSuccess: () => finish(),
  });
  const deleteList = useMutation({
    mutationFn: (id: string) => api.del(`/lists/${id}`),
    onSuccess: () => finish(),
  });

  function close() {
    createList.reset();
    renameList.reset();
    deleteList.reset();
    setDialog(null);
  }
  function finish() {
    queryClient.invalidateQueries({ queryKey: ["lists"] });
    close();
  }

  const total = lists?.reduce((sum, l) => sum + l.totalCount, 0) ?? 0;
  const open = lists?.reduce((sum, l) => sum + l.openCount, 0) ?? 0;
  const done = total - open;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  const message =
    total === 0
      ? "Create a list and add your first task."
      : percent === 100
        ? "All done. Great work!"
        : percent >= 80
          ? "Great, your plan is almost done."
          : "Keep going, you're making progress.";

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div>
      <p className="text-sm text-ink/60">
        {today} · Hi, {firstName(user?.email)}
      </p>
      <h1 className="mt-1 text-3xl font-semibold leading-tight md:text-4xl">
        Let's become more <span className="text-sun">Productive</span>
      </h1>

      {/* Hero */}
      <section className="relative mt-6 overflow-hidden rounded-[2rem] bg-teal-deep p-6 text-white md:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full border-[22px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-sun/10" />

        <div className="relative flex items-center justify-between gap-4">
          <div>
            <p className="max-w-xs text-xl font-medium leading-snug">{message}</p>

            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-white/10 px-3 py-1.5">{lists?.length ?? 0} lists</span>
              <span className="rounded-full bg-white/10 px-3 py-1.5">{open} open</span>
              <span className="rounded-full bg-white/10 px-3 py-1.5">{done} done</span>
            </div>

            <button className={`${primaryBtn} mt-5 !px-5 !py-2.5`} onClick={() => setDialog({ type: "create" })}>
              <Plus size={16} /> New list
            </button>
          </div>

          <ProgressRing percent={percent} size={112} stroke={9} />
        </div>
      </section>

      {/* Lists */}
      <div className="mb-4 mt-10 flex items-end justify-between">
        <h2 className="text-lg font-semibold">Your lists</h2>
        {lists && lists.length > 0 && <span className="text-sm text-ink/50">{lists.length} total</span>}
      </div>

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-3xl bg-white/70" />
          ))}
        </div>
      )}
      {error && <p className="text-sm text-red-600">Could not load your lists. Refresh to try again.</p>}

      {lists && lists.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-teal-deep/20 p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-peach text-teal-deep">
            <ListChecks size={22} />
          </span>
          <p className="mt-4 font-medium">No lists yet</p>
          <p className="mt-1 text-sm text-ink/60">Create your first list to get started.</p>
          <button className={`${primaryBtn} mt-5`} onClick={() => setDialog({ type: "create" })}>
            <Plus size={16} /> New list
          </button>
        </div>
      )}

      {lists && lists.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lists.map((list, i) => {
            const v = variants[i % variants.length];
            const pct = list.totalCount === 0 ? 0 : Math.round(((list.totalCount - list.openCount) / list.totalCount) * 100);

            return (
              <li
                key={list.id}
                className={`relative rounded-3xl shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${v.card}`}
              >
                <Link to={`/lists/${list.id}`} className="block rounded-3xl p-5">
                  <span className={`grid h-11 w-11 place-items-center rounded-2xl ${v.icon}`}>
                    <ListChecks size={20} />
                  </span>
                  <h3 className={`mt-4 truncate text-base font-semibold ${v.title}`}>{list.name}</h3>
                  <p className={`mt-0.5 text-sm ${v.sub}`}>
                    {list.openCount} open · {list.totalCount} total
                  </p>
                  <div className={`mt-4 h-2 overflow-hidden rounded-full ${v.track}`}>
                    <div className={`h-full rounded-full transition-all duration-500 ${v.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className={`mt-2 text-xs ${v.sub}`}>{pct}% complete</p>
                </Link>

                <div className="absolute right-3 top-3 flex gap-1">
                  <button
                    aria-label={`Rename ${list.name}`}
                    className={`${iconBtn} ${v.action}`}
                    onClick={() => setDialog({ type: "rename", list })}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    aria-label={`Delete ${list.name}`}
                    className={`${iconBtn} ${v.action} hover:text-red-500`}
                    onClick={() => setDialog({ type: "delete", list })}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            );
          })}

          <li>
            <button
              onClick={() => setDialog({ type: "create" })}
              className="flex h-full min-h-44 w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-teal-deep/20 text-teal-deep/70 transition hover:border-sun hover:bg-white/60"
            >
              <span className="grid h-11 w-11 place-items-center rounded-full bg-sun text-teal-deep">
                <Plus size={22} />
              </span>
              <span className="text-sm font-medium">New list</span>
            </button>
          </li>
        </ul>
      )}

      {/* Dialogs */}
      {dialog?.type === "create" && (
        <Modal title="New list" onClose={close}>
          <NameForm
            submitLabel="Create"
            pending={createList.isPending}
            error={createList.error?.message}
            onSubmit={(name) => createList.mutate(name)}
            onCancel={close}
          />
        </Modal>
      )}

      {dialog?.type === "rename" && (
        <Modal title="Rename list" onClose={close}>
          <NameForm
            initial={dialog.list.name}
            submitLabel="Save"
            pending={renameList.isPending}
            error={renameList.error?.message}
            onSubmit={(name) => renameList.mutate({ id: dialog.list.id, name })}
            onCancel={close}
          />
        </Modal>
      )}

      {dialog?.type === "delete" && (
        <Modal title="Delete list?" onClose={close}>
          <p className="text-sm text-ink/70">
            “{dialog.list.name}” and all its items will be permanently deleted. This can't be undone.
          </p>
          {deleteList.error && <p className="mt-2 text-sm text-red-600">{deleteList.error.message}</p>}
          <div className="mt-5 flex justify-end gap-3">
            <button className={secondaryBtn} onClick={close}>
              Cancel
            </button>
            <button
              className={dangerBtn}
              disabled={deleteList.isPending}
              onClick={() => deleteList.mutate(dialog.list.id)}
            >
              {deleteList.isPending ? "Deleting…" : "Delete"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}