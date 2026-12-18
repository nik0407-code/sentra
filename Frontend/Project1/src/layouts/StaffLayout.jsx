import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import {
  BookOpen,
  ClipboardList,
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  User,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Footer from '../components/Footer';

const STAFF_LINKS = [
  { label: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
  { label: 'Report Incident', to: '/staff/report', icon: FilePlus2 },
  { label: 'My Reports', to: '/staff/my-incidents', icon: FolderKanban },
  { label: 'Assigned Incidents', to: '/staff/incidents', icon: ClipboardList },
  { label: 'Awareness', to: '/staff/awareness', icon: BookOpen },
  { label: 'Profile', to: '/staff/profile', icon: User },
];

export default function StaffLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      <Sidebar
        title="Staff Portal"
        links={STAFF_LINKS}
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
