import { useEffect, useState } from "react";
import api from "../api/axios";
import DepartmentSelect from "../components/DepartmentSelect";
import ConfirmDialog from "../components/ConfirmDialog";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const subjects = ["Backend Development Fundamentals", "Advanced Data Structures", "Linear Algebra", "Foundation of Data Science"];
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";
const empty = { day: "Monday", subject: "", facultyName: "", startTime: "", endTime: "", roomNumber: "" };

export default function Timetable({ admin = false }) {
  const [group, setGroup] = useState({ department: "AIDE", year: "1" });
  const [assigned, setAssigned] = useState(null);
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [target, setTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    api.get(admin ? "/timetables" : "/timetables/my", admin ? { params: group } : {})
      .then(({ data }) => {
        if (active) { setRows(data.data); setAssigned({ department: data.department, year: data.year }); }
      })
      .catch(err => { if (active) { setRows([]); setError(err.userMessage || "Unable to load timetable."); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [admin, group, revision]);

  function add() { setForm(empty); setEditing(""); setShowForm(true); setError(""); setNotice(""); }
  function edit(row) { setForm({ ...row }); setEditing(row._id); setShowForm(true); setError(""); setNotice(""); }
  function change(event) { setForm(old => ({ ...old, [event.target.name]: event.target.value })); }
  async function save(event) {
    event.preventDefault();
    if (!form.startTime || !form.endTime || form.startTime >= form.endTime) {
      setError("End time must be after start time."); return;
    }
    setBusy(true); setError(""); setNotice("");
    try {
      const payload = { ...form, department: group.department, year: Number(group.year) };
      const response = editing ? await api.put("/timetables/" + editing, payload) : await api.post("/timetables", payload);
      setNotice(response.data.warning || "Class saved.");
      setShowForm(false); setEditing(""); setRevision(n => n + 1);
    } catch (err) { setError(err.userMessage || "Unable to save class."); }
    finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await api.delete("/timetables/" + target._id);
      setNotice(response.data.warning || "Class deleted.");
      if (editing === target._id) { setShowForm(false); setEditing(""); }
      setTarget(null); setRevision(n => n + 1);
    } catch (err) { setError(err.userMessage || "Unable to delete class."); setTarget(null); }
    finally { setBusy(false); }
  }
  const today = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Asia/Kolkata" }).format(new Date());
  function table(day) {
    const entries = rows.filter(row => row.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
    return <section key={day} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <h3 className="border-b bg-slate-50 px-4 py-3 font-semibold text-slate-800">{day}</h3>
      {!entries.length ? <p className="p-4 text-sm text-slate-500">No classes scheduled.</p> :
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="text-slate-600"><tr>{["Time", "Subject", "Faculty", "Room", ...(admin ? ["Actions"] : [])].map(h => <th key={h} className="px-4 py-2">{h}</th>)}</tr></thead>
          <tbody>{entries.map(row => <tr key={row._id} className="border-t">
            <td className="whitespace-nowrap px-4 py-3">{row.startTime} – {row.endTime}</td>
            <td className="px-4 py-3">{row.subject}</td><td className="px-4 py-3">{row.facultyName}</td>
            <td className="px-4 py-3">{row.roomNumber}</td>
            {admin && <td className="space-x-3 whitespace-nowrap px-4 py-3"><button onClick={() => edit(row)} className="text-blue-700">Edit</button><button onClick={() => setTarget(row)} className="text-red-700">Delete</button></td>}
          </tr>)}</tbody>
        </table></div>}
    </section>;
  }
  return <div className="space-y-6">
    <div><h2 className="text-2xl font-bold text-slate-900">{admin ? "Timetable management" : "My timetable"}</h2>
      {!admin && assigned && <p className="text-sm text-slate-600">{assigned.department} · Year {assigned.year}</p>}</div>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {notice && <p role="status" className="text-green-700">{notice}</p>}
    {admin && <div className="grid items-end gap-3 rounded-lg border bg-white p-4 sm:grid-cols-3">
      <label>Department<DepartmentSelect value={group.department} onChange={e => { if (e.target.value) { setGroup({ ...group, department: e.target.value }); setShowForm(false); } }} className={input} /></label>
      <label>Year<select value={group.year} onChange={e => { setGroup({ ...group, year: e.target.value }); setShowForm(false); }} className={input}>{[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}</select></label>
      <button onClick={add} className="rounded-lg bg-blue-700 px-4 py-2 text-white">Add class</button>
    </div>}
    {admin && showForm && <form onSubmit={save} className="space-y-4 rounded-lg border bg-white p-5">
      <h3 className="font-semibold">{editing ? "Edit class" : "Add class"}</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label>Day<select name="day" value={form.day} onChange={change} className={input}>{days.map(d => <option key={d}>{d}</option>)}</select></label>
        <label>Subject<input name="subject" list="timetable-subjects" value={form.subject} onChange={change} required maxLength={160} className={input} />
          <datalist id="timetable-subjects">{subjects.map(s => <option key={s} value={s} />)}</datalist></label>
        <label>Faculty name<input name="facultyName" value={form.facultyName} onChange={change} required maxLength={120} className={input} /></label>
        <label>Start time<input type="time" name="startTime" value={form.startTime} onChange={change} required className={input} /></label>
        <label>End time<input type="time" name="endTime" value={form.endTime} onChange={change} required className={input} /></label>
        <label>Room number<input name="roomNumber" value={form.roomNumber} onChange={change} required maxLength={80} className={input} /></label>
      </div>
      <button disabled={busy} className="rounded-lg bg-blue-700 px-4 py-2 text-white">{busy ? "Saving..." : "Save class"}</button>
      <button type="button" onClick={() => setShowForm(false)} className="ml-3">Cancel</button>
    </form>}
    {loading ? <p>Loading timetable...</p> : <>
      {!admin && <div className="space-y-3"><h3 className="text-lg font-semibold">Today’s classes</h3>{days.includes(today) ? table(today) : <p>No classes scheduled today.</p>}</div>}
      <div className="space-y-3"><h3 className="text-lg font-semibold">Weekly timetable</h3>{days.map(table)}</div>
    </>}
    <ConfirmDialog open={Boolean(target)} title="Delete class" message="Permanently delete this timetable entry?" onCancel={() => setTarget(null)} onConfirm={remove} loading={busy} />
  </div>;
}
