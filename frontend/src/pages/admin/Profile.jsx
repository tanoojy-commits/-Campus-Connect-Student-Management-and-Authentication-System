import { useAuth } from "../../context/AuthContext";

export default function AdminProfile() {
  const { user } = useAuth();
  const created = user?.createdAt ? new Date(user.createdAt) : null;
  const fields = [
    ["Full name", user?.name],
    ["Email address", user?.email],
    ["Account role", user?.role],
    ["Account created", created && !Number.isNaN(created.getTime()) ? created.toLocaleDateString() : null],
  ];
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#14243E]">Administrator Profile</h2>
        <p className="mt-1 text-sm text-[#64748B]">Your account information.</p>
      </div>
      <dl className="max-w-3xl divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white px-6">
        {fields.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-4 sm:grid-cols-2">
            <dt className="text-sm text-[#64748B]">{label}</dt>
            <dd className="break-words text-sm font-semibold text-[#0F172A]">{value || "—"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
