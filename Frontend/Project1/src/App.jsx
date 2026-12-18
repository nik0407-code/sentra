import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import useAuth from './hooks/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import Loading from './components/Loading';
import ToastContainer from './components/Toast';
import { ROLES } from './utils/constants';
import { getDashboardPathByRole } from './utils/helpers';

// Layouts
import AuthLayout from './layouts/AuthLayout';
import StudentLayout from './layouts/StudentLayout';
import StaffLayout from './layouts/StaffLayout';
import AdminLayout from './layouts/AdminLayout';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import NotFoundPage from './pages/public/NotFoundPage';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import ReportIncident from './pages/student/ReportIncident';
import MyIncidents from './pages/student/MyIncidents';
import IncidentDetails from './pages/student/IncidentDetails';
import AwarenessHub from './pages/student/AwarenessHub';
import StudentProfile from './pages/student/StudentProfile';

// Staff Pages
import StaffDashboard from './pages/staff/StaffDashboard';
import AssignedIncidents from './pages/staff/AssignedIncidents';
import StaffIncidentDetails from './pages/staff/StaffIncidentDetails';
import StaffProfile from './pages/staff/StaffProfile';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AllIncidents from './pages/admin/AllIncidents';
import ManageIncidents from './pages/admin/ManageIncidents';
import AssignIncident from './pages/admin/AssignIncident';
import ManageAwareness from './pages/admin/ManageAwareness';
import CreateAwareness from './pages/admin/CreateAwareness';
import ManageStaff from './pages/admin/ManageStaff';
import AdminProfile from './pages/admin/AdminProfile';

function AuthRedirect({ children }) {
  const { isAuthenticated, user, sessionChecking } = useAuth();

  if (sessionChecking) {
    return <Loading fullScreen message="Verifying your session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={getDashboardPathByRole(user?.role)} replace />;
  }

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />

      <Route
        element={
          <AuthRedirect>
            <AuthLayout />
          </AuthRedirect>
        }
      >
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Student Routes */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]} />}>
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<Navigate to="/student/dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="report" element={<ReportIncident />} />
          <Route path="incidents" element={<MyIncidents />} />
          <Route path="incidents/:id" element={<IncidentDetails />} />
          <Route path="awareness" element={<AwarenessHub />} />
          <Route path="profile" element={<StudentProfile />} />
        </Route>
      </Route>

      {/* Staff Routes */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.STAFF]} />}>
        <Route path="/staff" element={<StaffLayout />}>
          <Route index element={<Navigate to="/staff/dashboard" replace />} />
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="report" element={<ReportIncident />} />
          <Route path="my-incidents" element={<MyIncidents />} />
          <Route path="my-incidents/:id" element={<IncidentDetails />} />
          <Route path="incidents" element={<AssignedIncidents />} />
          <Route path="incidents/:id" element={<StaffIncidentDetails />} />
          <Route path="awareness" element={<AwarenessHub />} />
          <Route path="profile" element={<StaffProfile />} />
        </Route>
      </Route>

      {/* Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="student-incidents" element={<AllIncidents reporterType="student" />} />
          <Route path="staff-incidents" element={<AllIncidents reporterType="staff" />} />
          <Route path="incidents" element={<AllIncidents reporterType="all" />} />
          <Route path="manage-incidents" element={<ManageIncidents />} />
          <Route path="assign" element={<AssignIncident />} />
          <Route path="assign-incident" element={<Navigate to="/admin/assign" replace />} />
          <Route path="awareness" element={<ManageAwareness />} />
          <Route path="awareness/create" element={<CreateAwareness />} />
          <Route path="staff" element={<ManageStaff />} />
          <Route path="profile" element={<AdminProfile />} />
        </Route>
      </Route>

      {/* 404 Page */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <ToastContainer />
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
