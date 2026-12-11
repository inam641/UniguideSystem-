import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "../components/AppShell";
import ProtectedRoute from "../components/ProtectedRoute";
import LandingPage from "../pages/LandingPage";
import Login from "../pages/Login";
import Register from "../pages/Register";
import StudentDashboard from "../pages/StudentDashboard";
import Chat from "../pages/Chat";
import Profile from "../pages/Profile";
import AdminDashboard from "../pages/AdminDashboard";
import HandbookManagement from "../pages/HandbookManagement";
import Feedback from "../pages/Feedback";

function ProtectedShell({ role }) {
  return <ProtectedRoute role={role}><AppShell /></ProtectedRoute>;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedShell role="student" />}>
        <Route path="/dashboard" element={<StudentDashboard />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/chat/:conversationId" element={<Chat />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/feedback" element={<Feedback />} />
      </Route>
      <Route element={<ProtectedShell role="admin" />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/handbooks" element={<HandbookManagement />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
