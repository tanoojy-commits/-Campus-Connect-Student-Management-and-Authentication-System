import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";

import StudentDashboard from "./pages/student/Dashboard";
import Profile from "./pages/student/Profile";

import AdminDashboard from "./pages/admin/Dashboard";
import Students from "./pages/admin/Students";
import AddStudent from "./pages/admin/AddStudent";
import EditStudent from "./pages/admin/EditStudent";
import StudentDetails from "./pages/admin/StudentDetails";
import AdminProfile from "./pages/admin/Profile";
import AdminAttendance from "./pages/admin/Attendance";
import AttendanceHistory from "./components/AttendanceHistory";
import Announcements from "./components/Announcements";
import LeaveRequests from "./pages/LeaveRequests";
import ActivityLogs from "./pages/admin/ActivityLogs";
import Timetable from "./pages/Timetable";
import ActivityWarning from "./components/ActivityWarning";

function AdminStudentAttendance() {
  const { id } = useParams();
  return <AttendanceHistory studentId={id} />;
}

// Shared authenticated shell with dark navy sidebar and top bar
const DashboardLayout = ({ title, children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <ActivityWarning />
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<Navigate to="/login" replace />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/activity-logs" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout title="Activity Logs"><ActivityLogs /></DashboardLayout></ProtectedRoute>} />
          <Route path="/admin/timetable" element={<ProtectedRoute allowedRoles={["admin"]}><DashboardLayout title="Timetable"><Timetable admin /></DashboardLayout></ProtectedRoute>} />
          <Route path="/student/timetable" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout title="My Timetable"><Timetable /></DashboardLayout></ProtectedRoute>} />
          <Route path="/student/attendance" element={
            <ProtectedRoute allowedRoles={["student"]}><DashboardLayout title="My Attendance"><AttendanceHistory /></DashboardLayout></ProtectedRoute>
          } />
          <Route path="/student/announcements" element={
            <ProtectedRoute allowedRoles={["student"]}><DashboardLayout title="Announcements"><Announcements /></DashboardLayout></ProtectedRoute>
          } />
          <Route path="/admin/attendance" element={
            <ProtectedRoute allowedRoles={["admin"]}><DashboardLayout title="Attendance"><AdminAttendance /></DashboardLayout></ProtectedRoute>
          } />
          <Route path="/admin/attendance/student/:id" element={
            <ProtectedRoute allowedRoles={["admin"]}><DashboardLayout title="Student Attendance"><AdminStudentAttendance /></DashboardLayout></ProtectedRoute>
          } />
          <Route path="/admin/announcements" element={
            <ProtectedRoute allowedRoles={["admin"]}><DashboardLayout title="Announcements"><Announcements admin /></DashboardLayout></ProtectedRoute>
          } />
          <Route path="/student/leaves" element={
            <ProtectedRoute allowedRoles={["student"]}><DashboardLayout title="Leave Requests"><LeaveRequests /></DashboardLayout></ProtectedRoute>
          } />
          <Route path="/admin/leaves" element={
            <ProtectedRoute allowedRoles={["admin"]}><DashboardLayout title="Leave Requests"><LeaveRequests admin /></DashboardLayout></ProtectedRoute>
          } />
          <Route path="/admin/profile" element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <DashboardLayout title="My Profile"><AdminProfile /></DashboardLayout>
            </ProtectedRoute>
          } />

          {/* Student routes */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRoles={["student"]}>
                <DashboardLayout title="Student Dashboard">
                  <StudentDashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute allowedRoles={["student", "admin"]}>
                <DashboardLayout title="My Profile">
                  <Profile />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          {/* Admin routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <DashboardLayout title="Admin Dashboard">
                  <AdminDashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/students"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <DashboardLayout title="Students">
                  <Students />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/students/add"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <DashboardLayout title="Add Student">
                  <AddStudent />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/students/:id"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <DashboardLayout title="Student Details">
                  <StudentDetails />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/students/:id/edit"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <DashboardLayout title="Edit Student">
                  <EditStudent />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
