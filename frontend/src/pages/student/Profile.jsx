import DepartmentSelect from "../../components/DepartmentSelect";
import { useEffect, useState } from "react";
import {
  Edit3,
  Save,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import Loading from "../../components/Loading";

const getInitials = (name = "CC") => {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const formatDate = (iso) => {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const Profile = () => {
  const { refreshProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: "",
    department: "",
    year: "1",
    phone: "",
  });
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const syncForm = (data) => {
    setForm({
      name: data.name || "",
      department: data.department || "",
      year: String(data.year || 1),
      phone: data.phone || "",
    });
  };

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const data = await refreshProfile();
        if (active) {
          setProfile(data);
          syncForm(data);
        }
      } catch (err) {
        if (active) {
          setError(err.userMessage || "Unable to load profile.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCancel = () => {
    if (profile) syncForm(profile);
    setEditing(false);
    setError("");
  };

  const handleSave = async (e) => {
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
      await api.put("/students/profile", {
        name: form.name.trim(),
        phone: form.phone.trim(),
      });

      const refreshed = await refreshProfile();
      setProfile(refreshed);
      syncForm(refreshed);
      setEditing(false);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.userMessage || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Loading message="Loading profile..." />;
  }

  if (!profile) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <span>{error || "Profile not found."}</span>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Avatar Summary Card */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm lg:col-span-1">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#0f1f3d] text-2xl font-bold text-white shadow-sm">
          {getInitials(profile.name)}
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900">
          {profile.name}
        </h2>
        <p className="mt-1 text-sm text-slate-500">{profile.email}</p>

        <div className="mt-3 flex items-center justify-center gap-2">
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold capitalize text-teal-700">
            {profile.role}
          </span>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Year {profile.year}
          </span>
        </div>

        <dl className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-left text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Student ID</dt>
            <dd className="font-semibold text-slate-900">
              {profile.studentId}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Department</dt>
            <dd className="text-right font-semibold text-slate-900">
              {profile.department}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Phone</dt>
            <dd className="font-semibold text-slate-900">
              {profile.phone || "Not provided"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Account Created</dt>
            <dd className="font-semibold text-slate-900">
              {formatDate(profile.createdAt)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Details & Edit Form Card */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Account Information
            </h3>
            <p className="text-xs text-slate-500">
              Editable fields: name and phone number. Department and academic
              year are managed by administrators.
            </p>
          </div>

          {!editing && (
            <button
              type="button"
              onClick={() => {
                setSuccess("");
                setError("");
                setEditing(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Edit3 className="h-4 w-4" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {success && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <span>{success}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prof-name"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Full Name
              </label>
              <input
                id="prof-name"
                name="name"
                type="text"
                disabled={!editing}
                value={form.name}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="prof-department"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Department
              </label>
              <DepartmentSelect
                id="prof-department"
                name="department"
                value={form.department}
                onChange={handleChange}
                disabled
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 disabled:bg-slate-50"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prof-year"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Academic Year
              </label>
              <select
                id="prof-year"
                name="year"
                disabled
                value={form.year}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="prof-phone"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Phone Number
              </label>
              <input
                id="prof-phone"
                name="phone"
                type="tel"
                disabled={!editing}
                value={form.phone}
                onChange={handleChange}
                placeholder="9876543210"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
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
                value={profile.email}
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
                value={profile.studentId}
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
                value={profile.role}
                disabled
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm capitalize text-slate-500"
              />
            </div>
          </div>

          {editing && (
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
              </button>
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
          )}
        </form>
      </div>
    </div>
  );
};

export default Profile;
