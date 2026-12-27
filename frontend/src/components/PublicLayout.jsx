import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";

export default function PublicLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <Link to="/" className="inline-flex items-center gap-3 text-xl font-bold tracking-tight text-[#14243E]">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#14243E] text-white"><GraduationCap size={23} aria-hidden="true" /></span>
            CampusConnect
          </Link>
          <nav aria-label="Account navigation" className="flex flex-wrap gap-2">
            <Link to="/login" className="rounded-lg border border-[#E2E8F0] px-4 py-2.5 text-sm font-semibold text-[#14243E]">Login</Link>
            <Link to="/register" className="rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white">Register</Link>
          </nav>
        </div>
      </header>
      <main className="flex flex-1 items-center">{children}</main>
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-5 py-5 text-sm text-[#64748B]">
          <span>CampusConnect · Student Management System</span>
          <Link to="/admin/login" className="font-medium text-[#2563EB]">Administrator login</Link>
        </div>
      </footer>
    </div>
  );
}
