import { useEffect, useState } from "react";
import api from "../api/axios";
import ConfirmDialog from "./ConfirmDialog";
import Loading from "./Loading";

export const formatPublished = (value) => value ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";

export default function Announcements({ admin = false, recent = false }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", description: "" });
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const response = await api.get("/announcements");
      setItems(response.data.data);
    } catch (err) {
      setError(err.userMessage || "Unable to load announcements.");
    } finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, []);

  function openForm(item) {
    setError(""); setNotice("");
    setEditing(item?._id || "new");
    setForm({ title: item?.title || "", description: item?.description || "" });
  }
  async function save(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      if (editing === "new") await api.post("/announcements", form);
      else await api.put(`/announcements/${editing}`, form);
      setEditing(null); setNotice("Announcement saved.");
      await refresh();
    } catch (err) { setError(err.userMessage || "Unable to save announcement."); }
    finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setError(""); setNotice("");
    try {
      await api.delete(`/announcements/${target._id}`);
      setTarget(null); setNotice("Announcement deleted.");
      await refresh();
    } catch (err) { setTarget(null); setError(err.userMessage || "Unable to delete announcement."); }
    finally { setBusy(false); }
  }
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-[#14243E]">{recent ? "Recent announcements" : "Announcements"}</h2>
        {admin && !recent && <button type="button" onClick={() => openForm(null)} className="rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white">Create announcement</button>}
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-[#DC2626]">{error}</p>}
      {notice && <p role="status" className="text-sm font-medium text-[#15803D]">{notice}</p>}
      {editing && admin && <form onSubmit={save} className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-5">
        <h3 className="font-semibold text-[#14243E]">{editing === "new" ? "New announcement" : "Edit announcement"}</h3>
        <label className="block text-sm font-medium">Title
          <input required maxLength={160} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 block w-full rounded-lg border border-[#E2E8F0] px-3 py-2" />
        </label>
        <label className="block text-sm font-medium">Description
          <textarea required maxLength={5000} rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 block w-full rounded-lg border border-[#E2E8F0] px-3 py-2" />
        </label>
        <div className="flex gap-3">
          <button disabled={busy} className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
          <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm">Cancel</button>
        </div>
      </form>}
      {loading ? <Loading message="Loading announcements..." /> : !items.length ? (
        <p className="rounded-lg border border-[#E2E8F0] bg-white p-5 text-sm text-[#64748B]">No announcements published.</p>
      ) : (recent ? items.slice(0, 3) : items).map((item) => (
        <article key={item._id} className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium text-[#64748B]">{formatPublished(item.createdAt)}</p>
          <h3 className="mt-1 font-semibold text-[#14243E]">{item.title}</h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#64748B]">{item.description}</p>
          {admin && !recent && <div className="mt-4 flex gap-4 text-sm font-semibold">
            <button type="button" onClick={() => openForm(item)} className="text-[#2563EB]">Edit</button>
            <button type="button" onClick={() => setTarget(item)} className="text-[#DC2626]">Delete</button>
          </div>}
        </article>
      ))}
      <ConfirmDialog open={Boolean(target)} title="Delete announcement" message={target ? `Permanently delete “${target.title}”?` : ""} confirmLabel="Delete" loading={busy} onCancel={() => setTarget(null)} onConfirm={remove} />
    </section>
  );
}
