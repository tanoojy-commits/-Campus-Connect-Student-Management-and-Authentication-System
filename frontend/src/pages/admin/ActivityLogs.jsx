import { useEffect, useState } from "react";
import api from "../../api/axios";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const initial = { date: "", action: "", module: "", student: "", search: "" };

export default function ActivityLogs() {
  const [form, setForm] = useState(initial);
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
    api.get("/activity-logs", { params: { ...params, page } }).then(({ data }) => {
      if (active) { setRows(data.data); setPages(data.pagination.pages); }
    }).catch(err => { if (active) setError(err.userMessage || "Unable to load activity logs."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters, page]);
  return <div className="space-y-5">
    <div><h2 className="text-2xl font-bold text-slate-900">Activity logs</h2><p className="text-sm text-slate-600">Read-only history of application changes.</p></div>
    <form className="grid gap-3 rounded-lg border bg-white p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={e => { e.preventDefault(); setPage(1); setFilters({ ...form }); }}>
      <label>Date<input className={input} type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
      <label>Search<input className={input} value={form.search} maxLength={160} onChange={e => setForm({ ...form, search: e.target.value })} placeholder="Action, module or description" /></label>
      <label>Action<select className={input} value={form.action} onChange={e => setForm({ ...form, action: e.target.value })}><option value="">All actions</option>{["register", "create", "update", "delete", "submit", "cancel", "approve", "reject", "publish", "password"].map(v => <option key={v}>{v}</option>)}</select></label>
      <label>Module<select className={input} value={form.module} onChange={e => setForm({ ...form, module: e.target.value })}><option value="">All modules</option>{["students", "attendance", "leaves", "announcements", "accounts", "timetable"].map(v => <option key={v}>{v}</option>)}</select></label>
      <label>Student MongoDB ID<input className={input} value={form.student} onChange={e => setForm({ ...form, student: e.target.value.trim() })} /></label>
      <button className="rounded-lg bg-blue-700 px-4 py-2 text-white">Apply filters</button>
      <button type="button" onClick={() => { setForm(initial); setFilters({ ...initial }); setPage(1); }} className="rounded-lg border px-4 py-2">Reset</button>
    </form>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {loading ? <p>Loading activity logs...</p> : !rows.length ? <p>No activity logs found.</p> : <div className="space-y-3">
      {rows.map(row => <article key={row._id} className="rounded-lg border bg-white p-4 text-sm">
        <div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">{row.module} · {row.action}</h3><time>{new Date(row.timestamp).toLocaleString()}</time></div>
        <p className="mt-1">{row.description}</p>
        <p className="text-slate-600">Performed by {row.actorName || row.actorId} ({row.actorRole}) · Target {row.targetId}</p>
        <details className="mt-2"><summary className="cursor-pointer text-blue-700">View values</summary>
          <div className="grid gap-3 sm:grid-cols-2">{[["Previous", row.previousValue], ["New", row.newValue]].map(([label, value]) => <div key={label}><strong>{label}</strong><pre className="overflow-auto whitespace-pre-wrap">{JSON.stringify(value, null, 2)}</pre></div>)}</div>
        </details>
      </article>)}
    </div>}
    <div className="flex items-center gap-4"><button disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {pages || 1}</span><button disabled={page >= pages || loading} onClick={() => setPage(page + 1)}>Next</button></div>
  </div>;
}
