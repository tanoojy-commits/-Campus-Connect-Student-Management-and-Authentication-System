import { NavLink, useNavigate } from "react-router-dom";
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  UserPlus,
  UserCircle,
  ClipboardCheck,
  Megaphone,
  CalendarDays,
  CalendarClock,
  LogOut,
  ClipboardList,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Sidebar = ({ open, onClose }) => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = isAdmin
    ? [
        { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { to: "/admin/students", label: "All Students", icon: Users, end: true },
        { to: "/admin/students/add", label: "Add Student", icon: UserPlus },
        { to: "/admin/attendance", label: "Attendance", icon: ClipboardCheck },
        { to: "/admin/announcements", label: "Announcements", icon: Megaphone },
        { to: "/admin/leaves", label: "Leave Requests", icon: CalendarDays },
        { to: "/admin/timetable", label: "Timetable", icon: CalendarClock },
        { to: "/admin/activity-logs", label: "Activity Logs", icon: ClipboardList },
        { to: "/admin/profile", label: "My Profile", icon: UserCircle },
      ]
    : [
        { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { to: "/student/profile", label: "My Profile", icon: UserCircle, end: true },
        { to: "/student/attendance", label: "My Attendance", icon: ClipboardCheck },
        { to: "/student/leaves", label: "Leave Requests", icon: CalendarDays },
        { to: "/student/announcements", label: "Announcements", icon: Megaphone },
        { to: "/student/timetable", label: "My Timetable", icon: CalendarClock },
      ];


  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/60 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#14243E] text-slate-200 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">
                CampusConnect
              </p>
              <p className="text-[11px] text-slate-400">
                {isAdmin ? "Admin Portal" : "Student Portal"}
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 px-3 py-5">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Navigation
          </p>
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom user summary */}
        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-lg bg-white/5 px-3 py-2.5">
            <p className="truncate text-sm font-medium text-white">
              {user?.name || "Authenticated User"}
            </p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
            <span className="mt-1.5 inline-block rounded-full bg-teal-500/20 px-2 py-0.5 text-[11px] font-semibold capitalize text-teal-300">
              {user?.role}
            </span>
          </div>

          <button type="button" onClick={() => { logout(); onClose?.(); navigate("/login"); }}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
