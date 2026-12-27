import { useEffect, useState } from "react";
import api from "../api/axios";
import DepartmentSelect from "../components/DepartmentSelect";
import ConfirmDialog from "../components/ConfirmDialog";
import subjects from "../../../shared/subjects.json";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const initial = { department: "", year: "", studentId: "", subject: "", assessmentName: "", assessmentDate: "", maximumMarks: "", obtainedMarks: "", published: false };
const emptyFilters = { search: "", department: "", year: "", subject: "" };

export default function Assessments({ admin = false }) {
  const [form, setForm] = useState(initial);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState([]);
  const [students, setStudents] = useState([]);
  const [editing, setEditing] = useState("");
  const [target, setTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filterForm, setFilterForm] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);

  async function refresh() {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
      const response = await api.get(admin ? "/assessments" : "/assessments/my", admin ? { params } : {});
      setRows(response.data.data);
      setSummary(response.data.subjectsSummary || []);
    } catch (err) { setError(err.userMessage || "Unable to load assessments."); }
    finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, [admin, filters]);
  useEffect(() => {
    let active = true;
    setStudents([]);
    if (!admin || !form.department || !form.year) return;
    async function load() {
      try {
        const all = [];
        let page = 1;
        let more = true;
        while (more && active) {
          const response = await api.get("/students", { params: { role: "student", department: form.department, year: form.year, page, limit: 50 } });
          all.push(...response.data.data);
          more = response.data.pagination.hasNextPage;
          page += 1;
        }
        if (active) setStudents(all);
      } catch (err) { if (active) setError(err.userMessage || "Unable to load students."); }
    }
    load();
    return () => { active = false; };
  }, [admin, form.department, form.year]);

  function change(event) {
    const { name, value, checked, type } = event.target;
    setForm((old) => ({ ...old, [name]: type === "checkbox" ? checked : value, ...(["department", "year"].includes(name) ? { studentId: "" } : {}) }));
  }
  async function save(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const payload = { ...form, year: Number(form.year), maximumMarks: Number(form.maximumMarks), obtainedMarks: Number(form.obtainedMarks) };
      const response = editing ? await api.put("/assessments/" + editing, payload) : await api.post("/assessments", payload);
      setNotice(response.data.warning || "Assessment saved.");
      setForm(initial); setEditing(""); await refresh();
    } catch (err) { setError(err.userMessage || "Unable to save assessment."); }
    finally { setBusy(false); }
  }
  function edit(row) {
    setEditing(row._id);
    setForm({ ...row, assessmentName: row.assessmentName || row.title, assessmentDate: row.assessmentDate || row.date,
      studentId: row.studentId?._id || row.studentId, year: String(row.year) });
    setError(""); setNotice("");
    window.scrollTo(0, 0);
  }
  async function remove() {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await api.delete("/assessments/" + target._id);
      setNotice(response.data.warning || "Assessment deleted.");
      if (editing === target._id) { setEditing(""); setForm(initial); }
      setTarget(null); await refresh();
    } catch (err) { setError(err.userMessage || "Unable to delete assessment."); setTarget(null); }
    finally { setBusy(false); }
  }
  async function publish(row) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await api.put("/assessments/" + row._id, { published: true });
      setNotice(response.data.warning || "Results published."); await refresh();
    } catch (err) { setError(err.userMessage || "Unable to publish."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6">
    <div><h2 className="text-2xl font-bold text-slate-900">Assessments</h2><p className="text-sm text-slate-600">{admin ? "Manage marks and publish results." : "Your published results and subject totals."}</p></div>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {notice && <p role="status" className="text-green-700">{notice}</p>}
    {admin && <form onSubmit={save} className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="font-semibold">{editing ? "Edit assessment" : "Add assessment"}</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label>Department<DepartmentSelect name="department" value={form.department} onChange={change} required className={input} /></label>
        <label>Year<select name="year" value={form.year} onChange={change} required className={input}><option value="">Select year</option>{[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}</select></label>
        <label>Student<select name="studentId" value={form.studentId} onChange={change} required className={input}><option value="">Select student</option>{students.map(s => <option key={s._id} value={s._id}>{s.name} · {s.studentId}</option>)}</select></label>
        <label>Subject<select name="subject" value={form.subject} onChange={change} required className={input}><option value="">Select subject</option>{subjects.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Assessment name<input name="assessmentName" value={form.assessmentName} onChange={change} required maxLength={160} className={input} /></label>
        <label>Date<input type="date" name="assessmentDate" value={form.assessmentDate} onChange={change} required className={input} /></label>
        <label>Maximum marks<input type="number" name="maximumMarks" min="1" step="any" value={form.maximumMarks} onChange={change} required className={input} /></label>
        <label>Obtained marks<input type="number" name="obtainedMarks" min="0" max={form.maximumMarks || undefined} step="any" value={form.obtainedMarks} onChange={change} required className={input} /></label>
        <label className="flex items-center gap-2"><input type="checkbox" name="published" checked={form.published} onChange={change} /> Published</label>
      </div>
      <button disabled={busy} className="rounded-lg bg-blue-700 px-4 py-2 text-white">{busy ? "Saving..." : "Save"}</button>
      {editing && <button type="button" onClick={() => { setEditing(""); setForm(initial); }} className="ml-3">Cancel edit</button>}
    </form>}
    {admin && <form className="grid gap-3 rounded-lg border bg-white p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={e => { e.preventDefault(); setFilters({ ...filterForm }); }}>
      <label>Search<input className={input} value={filterForm.search} maxLength={160} onChange={e => setFilterForm({ ...filterForm, search: e.target.value })} /></label>
      <label>Department<DepartmentSelect all className={input} value={filterForm.department} onChange={e => setFilterForm({ ...filterForm, department: e.target.value })} /></label>
      <label>Year<select className={input} value={filterForm.year} onChange={e => setFilterForm({ ...filterForm, year: e.target.value })}><option value="">All years</option>{[1, 2, 3, 4].map(y => <option key={y}>{y}</option>)}</select></label>
      <label>Subject<select className={input} value={filterForm.subject} onChange={e => setFilterForm({ ...filterForm, subject: e.target.value })}><option value="">All subjects</option>{subjects.map(s => <option key={s}>{s}</option>)}</select></label>
      <button className="rounded-lg bg-blue-700 px-4 py-2 text-white">Apply filters</button>
      <button type="button" onClick={() => { setFilterForm(emptyFilters); setFilters({ ...emptyFilters }); }} className="rounded-lg border px-4 py-2">Reset</button>
    </form>}
    {!admin && <div className="grid gap-3 sm:grid-cols-2">{summary.map(s => <div key={s.subject} className="rounded-lg border bg-white p-4"><h3 className="font-semibold">{s.subject}</h3><p>{s.obtainedMarks} / {s.maximumMarks} · {s.percentage == null ? "No results" : s.percentage + "%"}</p></div>)}</div>}
    {loading ? <p>Loading assessments...</p> : !rows.length ? <p>No assessments found.</p> : <div className="overflow-x-auto rounded-lg border bg-white">
      <table className="w-full text-left text-sm"><thead className="bg-slate-100"><tr>{["Assessment", "Subject", ...(admin ? ["Student", "Status"] : []), "Date", "Marks", ...(admin ? ["Actions"] : ["Percentage"])].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row._id} className="border-t"><td className="p-3">{row.assessmentName || row.title}</td><td className="p-3">{row.subject}</td>
          {admin && <><td className="p-3">{row.studentId?.name || "Unavailable"}</td><td className="p-3">{row.published ? "Published" : "Draft"}</td></>}
          <td className="p-3">{row.assessmentDate || row.date}</td><td className="p-3">{row.obtainedMarks} / {row.maximumMarks}</td>
          {admin ? <td className="space-x-3 p-3"><button onClick={() => edit(row)} className="text-blue-700">Edit</button>{!row.published && <button disabled={busy} onClick={() => publish(row)} className="text-blue-700">Publish</button>}<button onClick={() => setTarget(row)} className="text-red-700">Delete</button></td> : <td className="p-3">{Math.round(row.obtainedMarks / row.maximumMarks * 10000) / 100}%</td>}
        </tr>)}</tbody></table>
    </div>}
    <ConfirmDialog open={Boolean(target)} title="Delete assessment" message="Permanently delete this assessment?" onCancel={() => setTarget(null)} onConfirm={remove} loading={busy} />
  </div>;
}
