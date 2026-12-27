import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import Loading from "../../components/Loading";
import DepartmentSelect from "../../components/DepartmentSelect";

function todayInIndia() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (type) => parts.find((value) => value.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export default function AdminAttendance() {
  const [filters, setFilters] = useState({ date: todayInIndia(), department: "", year: "" });
  const [loaded, setLoaded] = useState(null);
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({});
  const [existing, setExisting] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadRoster(selection) {
    setBusy(true); setError(""); setNotice("");
    setLoaded(null); setStudents([]); setMarks({}); setExisting({});
    try {
      const { date, department, year } = selection;
      const attendance = await api.get("/attendance", { params: { date, department, year } });
      const roster = [];
      let page = 1;
      let more = true;
      while (more) {
        const response = await api.get("/students", { params: { department, year, page, limit: 50, role: "student" } });
        roster.push(...response.data.data);
        more = response.data.pagination.hasNextPage;
        page += 1;
      }
      const records = {};
      const values = {};
      for (const record of attendance.data.data) {
        const id = record.studentId?._id;
        if (id) { records[id] = record; values[id] = record.status; }
      }
      setStudents(roster); setExisting(records); setMarks(values); setLoaded({ ...selection });
      return true;
    } catch (err) { setError(err.userMessage || "Unable to load attendance roster."); return false; }
    finally { setBusy(false); }
  }

  async function save() {
    const changed = students.filter((student) => marks[student._id] && marks[student._id] !== existing[student._id]?.status);
    if (!changed.length) { setError("Select at least one new or changed attendance status."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const fresh = changed.filter((student) => !existing[student._id]);
      for (let i = 0; i < fresh.length; i += 1000) {
        await api.post("/attendance", { date: loaded.date, records: fresh.slice(i, i + 1000).map((student) => ({ studentId: student._id, status: marks[student._id] })) });
      }
      for (const student of changed.filter((item) => existing[item._id])) {
        await api.put(`/attendance/${existing[student._id]._id}`, { status: marks[student._id] });
      }
      if (await loadRoster(loaded)) setNotice("Attendance saved.");
    } catch (err) {
      const message = err.userMessage || "Unable to save attendance.";
      await loadRoster(loaded);
      setError(`${message} The roster was refreshed; check it before retrying.`);
    } finally { setBusy(false); }
  }

  const present = students.filter((student) => marks[student._id] === "present").length;
  const absent = students.filter((student) => marks[student._id] === "absent").length;
  return (
    <div className="space-y-5">
      <div><h2 className="text-2xl font-bold text-[#14243E]">Attendance management</h2><p className="mt-1 text-sm text-[#64748B]">Select a date and academic group to record or correct attendance.</p></div>
      <form onSubmit={(event) => { event.preventDefault(); loadRoster(filters); }} className="grid gap-4 rounded-lg border border-[#E2E8F0] bg-white p-5 md:grid-cols-4 md:items-end">
        <label className="text-sm font-medium">Academic date
          <input required type="date" value={filters.date} onChange={(e) => { setFilters({ ...filters, date: e.target.value }); setLoaded(null); }} className="mt-1 block w-full rounded-lg border border-[#E2E8F0] px-3 py-2" />
        </label>
        <label className="text-sm font-medium">Department
          <DepartmentSelect required value={filters.department} onChange={(e) => { setFilters({ ...filters, department: e.target.value }); setLoaded(null); }} className="mt-1 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2" />
        </label>
        <label className="text-sm font-medium">Academic year
          <select required value={filters.year} onChange={(e) => { setFilters({ ...filters, year: e.target.value }); setLoaded(null); }} className="mt-1 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
            <option value="">Select year</option>{[1, 2, 3, 4].map((year) => <option key={year} value={year}>Year {year}</option>)}
          </select>
        </label>
        <button disabled={busy} className="rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Load students</button>
      </form>
      {error && <p role="alert" className="text-sm text-[#DC2626]">{error}</p>}
      {notice && <p role="status" className="text-sm text-[#15803D]">{notice}</p>}
      {busy && <Loading message="Loading attendance..." />}
      {loaded && !busy && <>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[["Students", students.length], ["Present", present], ["Absent", absent], ["Unmarked", students.length - present - absent]].map(([label, value]) =>
            <div key={label} className="rounded-lg border border-[#E2E8F0] bg-white p-4"><p className="text-sm text-[#64748B]">{label}</p><p className="mt-1 text-xl font-bold text-[#14243E]">{value}</p></div>
          )}
        </div>
        <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] p-4">
            <h3 className="font-semibold text-[#14243E]">Roster · {loaded.date}</h3>
            <button type="button" disabled={!students.length} onClick={() => setMarks(Object.fromEntries(students.map((student) => [student._id, "present"])))} className="text-sm font-semibold text-[#2563EB]">Mark all present</button>
          </div>
          <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-[#64748B]"><tr>{["Registration", "Student", "Department", "Year", "Present", "Absent", "History"].map((label) => <th key={label} className="px-4 py-3">{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-[#E2E8F0]">{students.map((student) => <tr key={student._id}>
              <td className="px-4 py-3">{student.studentId}</td><td className="px-4 py-3 font-medium">{student.name}</td>
              <td className="px-4 py-3">{student.department}</td><td className="px-4 py-3">{student.year}</td>
              {["present", "absent"].map((status) => <td key={status} className="px-4 py-3"><input type="radio" name={student._id} aria-label={`${student.name} ${status}`} checked={marks[student._id] === status} onChange={() => setMarks({ ...marks, [student._id]: status })} /></td>)}
              <td className="px-4 py-3"><Link to={`/admin/attendance/student/${student._id}`} className="font-medium text-[#2563EB]">View</Link></td>
            </tr>)}</tbody>
          </table></div>
          {!students.length && <p className="p-5 text-sm text-[#64748B]">No matching students.</p>}
          <div className="border-t border-[#E2E8F0] p-4 text-right"><button type="button" disabled={!students.length} onClick={save} className="rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Save attendance</button></div>
        </section>
      </>}
    </div>
  );
}
