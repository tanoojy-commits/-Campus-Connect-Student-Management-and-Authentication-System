import departments from "../../../shared/departments.json";

export function normalizeDepartment(value) {
  if (typeof value !== "string") return "";
  const key = value.trim().replace(/\s+/g, " ").toLowerCase();
  return departments.find(({ name, aliases }) =>
    [name, ...aliases].some((entry) => entry.toLowerCase() === key)
  )?.name || "";
}

export default function DepartmentSelect({ value, onChange, all = false, ...props }) {
  const normalized = normalizeDepartment(value);
  return (
    <select {...props} value={normalized || value || ""} onChange={onChange}>
      <option value="">{all ? "All departments" : "Select department"}</option>
      {value && !normalized && <option value={value} disabled>Current: {value}</option>}
      {departments.map(({ name, code }) => <option key={name} value={name}>{name}{code ? ` (${code})` : ""}</option>)}
    </select>
  );
}
