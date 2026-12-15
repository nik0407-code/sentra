import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { BookOpen, FilePlus2, FolderKanban, LayoutDashboard, User } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Footer from '../components/Footer';

const STUDENT_LINKS = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Report Incident', to: '/student/report', icon: FilePlus2 },
  { label: 'My Incidents', to: '/student/incidents', icon: FolderKanban },
  { label: 'Awareness Hub', to: '/student/awareness', icon: BookOpen },
  { label: 'Profile', to: '/student/profile', icon: User },
];

export default function StudentLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      <Sidebar
        title="Student Portal"
        links={STUDENT_LINKS}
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
