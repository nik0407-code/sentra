import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import {
  FileSpreadsheet,
  FolderCog,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  ShieldCheck,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Footer from '../components/Footer';

const ADMIN_LINKS = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Student Incidents', to: '/admin/student-incidents', icon: GraduationCap },
  { label: 'Staff Incidents', to: '/admin/staff-incidents', icon: ShieldCheck },
  { label: 'All Incidents', to: '/admin/incidents', icon: FileSpreadsheet },
  { label: 'Manage Incidents', to: '/admin/manage-incidents', icon: FolderCog },
  { label: 'Assign Incidents', to: '/admin/assign', icon: UserCheck },
  { label: 'Awareness Management', to: '/admin/awareness', icon: Megaphone },
  { label: 'Manage Staff', to: '/admin/staff', icon: Users },
  { label: 'Profile', to: '/admin/profile', icon: User },
];

export default function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      <Sidebar
        title="Admin Console"
        links={ADMIN_LINKS}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar showMenuButton onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">{children || <Outlet />}</div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
