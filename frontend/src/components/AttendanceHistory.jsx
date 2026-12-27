import { useEffect, useState } from "react";
import api from "../api/axios";
import AttendanceSummary from "./AttendanceSummary";
import Loading from "./Loading";

export default function AttendanceHistory({ studentId }) {
  const [month, setMonth] = useState("");
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    const url = studentId ? `/attendance/student/${studentId}` : "/attendance/my-attendance";
    api.get(url, { params: !studentId && month ? { month } : {} }).then((response) => {
      if (!active) return;
      setData(response.data.data);
      setSummary(response.data.summary);
      setStudent(response.data.student || null);
    }).catch((err) => {
      if (active) setError(err.userMessage || "Unable to load attendance.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [studentId, month]);
  const rows = studentId && month ? data.filter((row) => row.date.startsWith(month)) : data;
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-[#14243E]">{studentId ? "Student attendance" : "My attendance"}</h2>
        {student && <p className="mt-1 text-sm text-[#64748B]">{student.name} · {student.studentId}</p>}
      </div>
      {loading ? <Loading message="Loading attendance..." /> : error ? <p role="alert" className="text-[#DC2626]">{error}</p> : <>
        <AttendanceSummary summary={summary} />
        <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E2E8F0] p-5">
            <h3 className="font-semibold text-[#14243E]">Attendance history</h3>
            <label className="text-sm font-medium text-[#64748B]">Month
              <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="ml-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-[#0F172A]" />
            </label>
            {month && <button type="button" onClick={() => setMonth("")} className="text-sm font-semibold text-[#2563EB]">Clear month</button>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] text-[#64748B]"><tr><th className="px-5 py-3">Date</th><th className="px-5 py-3">Status</th></tr></thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {rows.map((row) => <tr key={row._id}><td className="px-5 py-3">{row.date}</td><td className={`px-5 py-3 font-semibold ${row.status === "present" ? "text-[#15803D]" : "text-[#DC2626]"}`}>{row.status === "present" ? "Present" : "Absent"}</td></tr>)}
              </tbody>
            </table>
          </div>
          {!rows.length && <p className="p-5 text-sm text-[#64748B]">No attendance records.</p>}
        </section>
      </>}
    </div>
  );
}
