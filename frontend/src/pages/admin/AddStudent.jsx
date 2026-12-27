import DepartmentSelect from "../../components/DepartmentSelect";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, AlertCircle, Loader2, UserPlus } from "lucide-react";
import api from "../../api/axios";

const INITIAL_FORM = {
  name: "",
  studentId: "",
  email: "",
  password: "",
  department: "",
  year: "",
  phone: "",
};

const AddStudent = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    if (
      !form.name.trim() ||
      !form.studentId.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.department.trim() ||
      !form.year
    ) {
      return "Please fill in all required fields.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return "Please enter a valid email address.";
    }

    if (form.password.trim().length < 6) {
      return "Initial password must be at least 6 characters long.";
    }

    if (
      form.phone.trim() !== "" &&
      !/^[0-9+\-\s()]{7,20}$/.test(form.phone.trim())
    ) {
      return "Please enter a valid phone number.";
    }

    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/students", {
        name: form.name.trim(),
        studentId: form.studentId.trim(),
        email: form.email.trim(),
        password: form.password,
        department: form.department.trim(),
        year: Number(form.year),
        phone: form.phone.trim(),
      });

      navigate("/admin/students", {
        replace: true,
        state: {
          successMessage: `Student "${form.name.trim()}" was added successfully.`,
        },
      });
    } catch (err) {
      setError(err.userMessage || "Failed to add student.");
    } finally {
      setSubmitting(false);
    }
  };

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
            Add New Student
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Creates a new student account in MongoDB Atlas. Role is always set
            to <strong>student</strong> and password is hashed securely.
          </p>
        </div>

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
                htmlFor="add-name"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Full Name *
              </label>
              <input
                id="add-name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                placeholder="Diya Nair"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                required
              />
            </div>

            <div>
              <label
                htmlFor="add-studentId"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Student ID *
              </label>
              <input
                id="add-studentId"
                name="studentId"
                type="text"
                value={form.studentId}
                onChange={handleChange}
                placeholder="CC2026015"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="add-email"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Email Address *
              </label>
              <input
                id="add-email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="diya.nair@campus.edu"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                required
              />
            </div>

            <div>
              <label
                htmlFor="add-password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Initial Password *
              </label>
              <input
                id="add-password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Min 6 characters"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="add-department"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Department *
              </label>
              <DepartmentSelect
                id="add-department"
                name="department"
                value={form.department}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 disabled:bg-slate-50"
                required
              />
            </div>

            <div>
              <label
                htmlFor="add-year"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Year *
              </label>
              <select
                id="add-year"
                name="year"
                value={form.year}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                required
              >
                <option value="">Select</option>
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="add-phone"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Phone Number{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="add-phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              placeholder="9876543210"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <Link
              to="/admin/students"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              <span>{submitting ? "Adding Student..." : "Add Student"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddStudent;
