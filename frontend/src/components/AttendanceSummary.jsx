export default function AttendanceSummary({ summary }) {
  if (!summary) return null;
  const items = [
    ["Recorded days", summary.total],
    ["Present", summary.present],
    ["Absent", summary.absent],
    ["Attendance", summary.percentage === null ? "No attendance records" : `${summary.percentage}%`],
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <p className="text-sm font-medium text-[#64748B]">{label}</p>
          <p className="mt-2 text-xl font-bold text-[#14243E]">{value}</p>
        </div>
      ))}
    </div>
  );
}
