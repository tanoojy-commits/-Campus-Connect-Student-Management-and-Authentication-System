import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Edit3, AlertCircle } from "lucide-react";
import api from "../../api/axios";
import Loading from "../../components/Loading";

const getInitials = (name = "CC") => {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const formatDateTime = (iso) => {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const StudentDetails = () => {
  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadStudent = async () => {
      try {
        const response = await api.get(`/students/${id}`);
        if (active) {
          setStudent(response.data.data);
        }
      } catch (err) {
        if (active) {
          setError(err.userMessage || "Failed to load student details.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadStudent();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <Loading message="Loading student details..." />;
  }

  if (error || !student) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          to="/admin/students"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Students</span>
        </Link>
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error || "Student record not found."}</span>
        </div>
      </div>
    );
  }

  const fields = [
    { label: "Student ID", value: student.studentId },
    { label: "Full Name", value: student.name },
    { label: "Email Address", value: student.email },
    { label: "Department", value: student.department },
    { label: "Academic Year", value: `Year ${student.year}` },
    { label: "Phone Number", value: student.phone || "Not provided" },
    { label: "Account Role", value: student.role, capitalize: true },
    { label: "Registration Date", value: formatDateTime(student.createdAt) },
    { label: "Last Updated", value: formatDateTime(student.updatedAt) },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/students"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Students</span>
        </Link>

        <Link
          to={`/admin/attendance/student/${student._id}`}
          className="text-sm font-semibold text-[#2563EB]"
        >Attendance history</Link>
        <Link
          to={`/admin/students/${student._id}/edit`}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Edit3 className="h-4 w-4" />
          <span>Edit Student</span>
        </Link>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col items-start gap-4 border-b border-slate-100 bg-slate-50 px-6 py-6 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#0f1f3d] text-xl font-bold text-white">
            {getInitials(student.name)}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{student.name}</h2>
            <p className="text-sm text-slate-500">{student.email}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                {student.studentId}
              </span>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-teal-700">
                {student.role}
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(({ label, value, capitalize }) => (
            <div
              key={label}
              className="rounded-xl border border-slate-100 bg-slate-50 p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {label}
              </p>
              <p
                className={`mt-1 break-words text-sm font-semibold text-slate-900 ${
                  capitalize ? "capitalize" : ""
                }`}
              >
                {value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudentDetails;
