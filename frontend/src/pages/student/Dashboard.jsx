import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import Loading from "../../components/Loading";
import AttendanceSummary from "../../components/AttendanceSummary";
import Announcements from "../../components/Announcements";

export default function StudentDashboard() {
  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [leaveError, setLeaveError] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([api.get("/students/profile"), api.get("/attendance/my-summary")]).then(([p, s]) => {
      if (active) { setProfile(p.data.data); setSummary(s.data.data); }
    }).catch((err) => { if (active) setError(err.userMessage || "Unable to load dashboard."); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    api.get("/leaves/my").then((res) => { if (active) setLeaves(res.data.data.slice(0, 3)); })
      .catch((err) => { if (active) setLeaveError(err.userMessage || "Unable to load leave requests."); });
    return () => { active = false; };
  }, []);
  if (error) return <p role="alert" className="text-[#DC2626]">{error}</p>;
  if (!profile) return <Loading message="Loading dashboard..." />;
  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#E2E8F0] bg-white p-6">
        <h2 className="text-2xl font-bold text-[#14243E]">Welcome, {profile.name}</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          {[["Registration number", profile.studentId], ["Department", profile.department], ["Academic year", profile.year]].map(([label, value]) => <div key={label}><dt className="text-sm text-[#64748B]">{label}</dt><dd className="mt-1 font-semibold text-[#14243E]">{value}</dd></div>)}
        </dl>
        <Link to="/student/profile" className="mt-5 inline-block text-sm font-semibold text-[#2563EB]">View profile</Link>
      </section>
      <section className="space-y-3"><div className="flex justify-between"><h3 className="text-xl font-bold text-[#14243E]">Attendance</h3><Link to="/student/attendance" className="text-sm font-semibold text-[#2563EB]">View history</Link></div><AttendanceSummary summary={summary} /></section>
      <Announcements recent />
      <Link to="/student/announcements" className="text-sm font-semibold text-[#2563EB]">View all announcements</Link>
      <section className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-5">
        <div className="flex justify-between gap-3"><h3 className="font-semibold text-[#14243E]">Recent leave requests</h3>
          <Link to="/student/leaves" className="text-sm font-semibold text-[#2563EB]">View requests</Link></div>
        {leaveError ? <p role="alert" className="text-sm text-[#DC2626]">{leaveError}</p> : leaves.length ? leaves.map((leave) =>
          <div key={leave._id} className="flex flex-wrap justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-sm">
            <span>{leave.leaveType} · {leave.fromDate} to {leave.toDate}</span><span className="font-semibold capitalize">{leave.status}</span>
          </div>) : <p className="text-sm text-[#64748B]">No leave requests.</p>}
      </section>
    </div>
  );
}
