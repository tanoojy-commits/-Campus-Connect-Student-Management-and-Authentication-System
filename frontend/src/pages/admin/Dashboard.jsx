import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import Loading from "../../components/Loading";
import Announcements from "../../components/Announcements";
import departments from "../../../../shared/departments.json";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api.get("/students/stats").then((res) => { if (active) setStats(res.data.data); })
      .catch((err) => { if (active) setError(err.userMessage || "Unable to load dashboard."); });
    return () => { active = false; };
  }, []);
  if (error) return <p role="alert" className="text-[#DC2626]">{error}</p>;
  if (!stats) return <Loading message="Loading dashboard..." />;
  const departmentRows = departments.map(({ name }) => ({
    name, record: stats.departmentCounts.find((entry) => entry.department === name),
  }));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-[#14243E]">Administration dashboard</h2><p className="mt-1 text-sm text-[#64748B]">Student records and today's attendance.</p></div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/students/add" className="rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white">Add student</Link>
          <Link to="/admin/attendance" className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#14243E]">Mark attendance</Link>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[["Total students", stats.totalStudents], ["Departments", stats.totalDepartments], ["Present today", stats.presentToday], ["Absent today", stats.absentToday], ["Pending leave requests", stats.pendingLeaves], ["Announcements", stats.totalAnnouncements]].map(([label, value]) =>
          <div key={label} className="rounded-lg border border-[#E2E8F0] bg-white p-5"><p className="text-sm font-medium text-[#64748B]">{label}</p><p className="mt-2 text-2xl font-bold text-[#14243E]">{value ?? "—"}</p></div>
        )}
      </div>
      <Link to="/admin/leaves" className="text-sm font-semibold text-[#2563EB]">Review leave requests</Link>
      {stats.unrecognizedDepartmentCount > 0 && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        {stats.unrecognizedDepartmentCount} student records have departments outside the current list. Review them in Students.
      </p>}
      <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] p-5">
          <h3 className="font-semibold text-[#14243E]">Students by department and year</h3>
          <p className="mt-1 text-sm text-[#64748B]">Current student records in each academic group.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-[#64748B]">
              <tr><th className="px-5 py-3">Department</th>{[1, 2, 3, 4].map((year) => <th key={year} className="px-4 py-3">Year {year}</th>)}<th className="px-4 py-3">Total</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {departmentRows.map(({ name, record: row }) => {
                return <tr key={name}>
                  <th scope="row" className="px-5 py-3 font-medium text-[#14243E]">{name}</th>
                  {[1, 2, 3, 4].map((year) => <td key={year} className="px-4 py-3">{row?.studentsByYear?.[`year${year}`] ?? 0}</td>)}
                  <td className="px-4 py-3 font-semibold">{row?.count ?? 0}</td>
                </tr>;
              })}
            </tbody>
            <tfoot className="border-t border-[#E2E8F0] bg-[#F8FAFC] font-semibold text-[#14243E]">
              <tr>
                <th scope="row" className="px-5 py-3">Approved departments</th>
                {[1, 2, 3, 4].map((year) => <td key={year} className="px-4 py-3">{departmentRows.reduce((sum, row) => sum + (row.record?.studentsByYear?.[`year${year}`] || 0), 0)}</td>)}
                <td className="px-4 py-3">{departmentRows.reduce((sum, row) => sum + (row.record?.count || 0), 0)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
      <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] p-5"><h3 className="font-semibold text-[#14243E]">Recently registered students</h3><Link to="/admin/students" className="text-sm font-semibold text-[#2563EB]">View all</Link></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm">
          <thead className="bg-[#F8FAFC] text-[#64748B]"><tr>{["Registration", "Name", "Department", "Year"].map((label) => <th key={label} className="px-5 py-3">{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-[#E2E8F0]">{stats.recentStudents.map((student) => <tr key={student._id}>
            <td className="px-5 py-3">{student.studentId}</td><td className="px-5 py-3"><Link to={`/admin/students/${student._id}`} className="font-medium text-[#2563EB]">{student.name}</Link></td><td className="px-5 py-3">{student.department}</td><td className="px-5 py-3">{student.year}</td>
          </tr>)}</tbody>
        </table></div>
        {!stats.recentStudents.length && <p className="p-5 text-sm text-[#64748B]">No student records.</p>}
      </section>
      <Announcements recent />
      <Link to="/admin/announcements" className="text-sm font-semibold text-[#2563EB]">Manage announcements</Link>
    </div>
  );
}
