import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";
import DepartmentSelect from "../components/DepartmentSelect";
import Loading from "../components/Loading";

const inputClass = "mt-1 block w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A]";
const buttonClass = "rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
const emptyForm = { leaveType: "", fromDate: "", toDate: "", reason: "" };

export default function LeaveRequests({ admin = false }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [filters, setFilters] = useState({ department: "", year: "", status: "" });
  const [remarks, setRemarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const params = admin ? Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) : {};
      const response = await api.get(admin ? "/leaves" : "/leaves/my", { params });
      setItems(response.data.data);
    } catch (err) { setError(err.userMessage || "Unable to load leave requests."); }
    finally { setLoading(false); }
  }, [admin, filters]);
  useEffect(() => { refresh(); }, [refresh]);

  async function submit(event) {
    event.preventDefault();
    setError(""); setNotice("");
    if (!form.leaveType || !form.fromDate || !form.toDate || form.fromDate > form.toDate || !form.reason.trim()) {
      setError("Choose a leave type, valid date range and reason."); return;
    }
    setBusy(true);
    try {
      await api.post("/leaves", form);
      setForm(emptyForm); setNotice("Leave application submitted.");
      await refresh();
    } catch (err) { setError(err.userMessage || "Unable to submit leave."); }
    finally { setBusy(false); }
  }

  async function action(id, decision) {
    setBusy(true); setError(""); setNotice("");
    try {
      if (decision === "cancelled") await api.put(`/leaves/${id}/cancel`);
      else await api.put(`/leaves/${id}/review`, { status: decision, adminRemarks: remarks[id] || "" });
      setNotice(decision === "cancelled" ? "Application cancelled." : "Leave decision saved.");
      await refresh();
    } catch (err) { setError(err.userMessage || "Unable to update leave request."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <div><h2 className="text-2xl font-bold text-[#14243E]">Leave requests</h2>
        <p className="mt-1 text-sm text-[#64748B]">{admin ? "Review and manage student leave applications." : "Apply for leave and track your applications."}</p>
      </div>
      {error && <p role="alert" className="text-sm text-[#DC2626]">{error}</p>}
      {notice && <p role="status" className="text-sm font-medium text-[#15803D]">{notice}</p>}
      {!admin && <form onSubmit={submit} className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-5">
        <h3 className="font-semibold text-[#14243E]">Apply for leave</h3>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-sm font-medium">Leave type
            <select required value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })} className={inputClass}>
              <option value="">Select type</option>{["Medical", "Personal", "Family", "Other"].map((type) => <option key={type}>{type}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Start date
            <input required type="date" value={form.fromDate} onChange={(e) => setForm({ ...form, fromDate: e.target.value })} className={inputClass} />
          </label>
          <label className="text-sm font-medium">End date
            <input required type="date" min={form.fromDate || undefined} value={form.toDate} onChange={(e) => setForm({ ...form, toDate: e.target.value })} className={inputClass} />
          </label>
        </div>
        <label className="block text-sm font-medium">Reason
          <textarea required maxLength={2000} rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className={inputClass} />
        </label>
        <button disabled={busy} className={buttonClass}>{busy ? "Submitting…" : "Submit application"}</button>
      </form>}
      {admin && <div className="grid gap-4 rounded-lg border border-[#E2E8F0] bg-white p-5 md:grid-cols-3">
        <label className="text-sm font-medium">Department
          <DepartmentSelect all value={filters.department} onChange={(e) => setFilters({ ...filters, department: e.target.value })} className={inputClass} />
        </label>
        <label className="text-sm font-medium">Academic year
          <select value={filters.year} onChange={(e) => setFilters({ ...filters, year: e.target.value })} className={inputClass}>
            <option value="">All years</option>{[1, 2, 3, 4].map((year) => <option key={year} value={year}>Year {year}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Status
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className={inputClass}>
            <option value="">All statuses</option>{["pending", "approved", "rejected", "cancelled"].map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
      </div>}
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-[#14243E]">{admin ? "Applications" : "Application history"}</h3>
        {loading ? <Loading message="Loading leave requests..." /> : !items.length ? <p className="rounded-lg border border-[#E2E8F0] bg-white p-5 text-sm text-[#64748B]">No leave requests found.</p> :
          items.map((item) => <article key={item._id} className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-5">
            <div className="flex flex-wrap justify-between gap-2">
              <div><h4 className="font-semibold text-[#14243E]">{item.leaveType} leave</h4>
                {admin && <p className="text-sm text-[#64748B]">{item.studentId?.name || "Student unavailable"} · {item.studentId?.studentId} · {item.studentId?.department} · Year {item.studentId?.year}</p>}
              </div>
              <span className="text-sm font-semibold capitalize text-[#14243E]">{item.status}</span>
            </div>
            <p className="text-sm text-[#64748B]">{item.fromDate} to {item.toDate} · Applied {new Date(item.createdAt).toLocaleDateString()}</p>
            <p className="whitespace-pre-wrap break-words text-sm">{item.reason}</p>
            {item.adminRemarks && <p className="text-sm text-[#64748B]">Administrator remarks: {item.adminRemarks}</p>}
            {item.status === "pending" && (admin ? <>
              <label className="block text-sm font-medium">Remarks
                <textarea maxLength={2000} value={remarks[item._id] || ""} onChange={(e) => setRemarks({ ...remarks, [item._id]: e.target.value })} className={inputClass} />
              </label>
              <div className="flex gap-3">
                <button disabled={busy} onClick={() => action(item._id, "approved")} className={buttonClass}>Approve</button>
                <button disabled={busy} onClick={() => action(item._id, "rejected")} className="rounded-lg border border-[#DC2626] px-4 py-2 text-sm font-semibold text-[#DC2626] disabled:opacity-50">Reject</button>
              </div>
            </> : <button disabled={busy} onClick={() => action(item._id, "cancelled")} className="text-sm font-semibold text-[#DC2626] disabled:opacity-50">Cancel application</button>)}
          </article>)}
      </section>
    </div>
  );
}
