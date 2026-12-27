import DepartmentSelect from "../../components/DepartmentSelect";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import api from "../../api/axios";
import Loading from "../../components/Loading";

const EditStudent = () => {
  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const [form, setForm] = useState({
    name: "",
    department: "",
    year: "1",
    phone: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    const loadStudent = async () => {
      try {
        const response = await api.get(`/students/${id}`);
        if (active) {
          const data = response.data.data;
          setStudent(data);
          setForm({
            name: data.name || "",
            department: data.department || "",
            year: String(data.year || 1),
            phone: data.phone || "",
          });
        }
      } catch (err) {
        if (active) {
          setError(err.userMessage || "Failed to load student record.");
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError("");
    setSuccess("");

    if (!form.name.trim() || !form.department.trim()) {
      setError("Name and department are required.");
      return;
    }

    if (
      form.phone.trim() !== "" &&
      !/^[0-9+\-\s()]{7,20}$/.test(form.phone.trim())
    ) {
      setError("Please enter a valid phone number.");
      return;
    }

    setSaving(true);
    try {
      const response = await api.put(`/students/${id}`, {
        name: form.name.trim(),
        department: form.department.trim(),
        year: Number(form.year),
        phone: form.phone.trim(),
      });

      const updated = response.data.data;
      setStudent(updated);
      setForm({
        name: updated.name,
        department: updated.department,
        year: String(updated.year),
        phone: updated.phone || "",
      });
      setSuccess("Student record updated successfully.");
    } catch (err) {
      setError(err.userMessage || "Failed to update student record.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loading message="Loading student record..." />;
  }

  if (!student) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link
          to="/admin/students"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Students</span>
        </Link>
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error || "Student not found."}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        to="/admin/students"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Students</span>
      </Link>

      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Edit Student Record
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Only <strong>name</strong>, <strong>department</strong>,{" "}
            <strong>year</strong>, and <strong>phone</strong> can be updated.
            Password, email, student ID, and role are protected.
          </p>
        </div>

        {success && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <span>{success}</span>
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-name"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Full Name *
              </label>
              <input
                id="edit-name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                required
              />
            </div>

            <div>
              <label
                htmlFor="edit-department"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Department *
              </label>
              <DepartmentSelect
                id="edit-department"
                name="department"
                value={form.department}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 disabled:bg-slate-50"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-year"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Academic Year *
              </label>
              <select
                id="edit-year"
                name="year"
                value={form.year}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                required
              >
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-phone"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Phone Number
              </label>
              <input
                id="edit-phone"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          {/* Read-only protected fields */}
          <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-500">
                Email (locked)
              </label>
              <input
                type="text"
                value={student.email}
                disabled
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-500">
                Student ID (locked)
              </label>
              <input
                type="text"
                value={student.studentId}
                disabled
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-500">
                Role (locked)
              </label>
              <input
                type="text"
                value={student.role}
                disabled
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm capitalize text-slate-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Link
              to={`/admin/students/${id}`}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              View Details
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditStudent;
