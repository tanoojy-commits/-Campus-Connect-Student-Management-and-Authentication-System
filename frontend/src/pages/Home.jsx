import { Link } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";

export default function Home() {
  return (
    <PublicLayout>
      <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:py-28">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#2563EB]">Academic management</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight text-[#14243E] sm:text-5xl">CampusConnect</h1>
          <p className="mt-5 text-lg leading-8 text-[#64748B]">A central workspace for student records, attendance and academic announcements.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login" className="rounded-lg bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white">Login</Link>
            <Link to="/register" className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-3 text-sm font-semibold text-[#14243E]">Register</Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
