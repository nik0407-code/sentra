import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer({ detailed = false }) {
  if (!detailed) {
    return (
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-[#64748B] sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-[#14243A]">
            <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
            <span className="font-semibold">SENTRA</span>
            <span className="text-slate-300">|</span>
            <span>Campus Safety &amp; Incident Reporting System</span>
          </div>
          <p>&copy; {new Date().getFullYear()} Sentra Campus Safety. All rights reserved.</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-slate-200 bg-[#14243A] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E3555]">
                <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
              </span>
              <span className="text-lg font-bold tracking-tight">SENTRA</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              A dedicated campus safety platform enabling confidential incident reporting,
              transparent tracking, and safety awareness.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Navigation</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="#home" className="hover:text-white">
                  Home
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-white">
                  About Sentra
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-white">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#resources" className="hover:text-white">
                  Safety Resources
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Safety Portals</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/login" className="hover:text-white">
                  Portal Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link to="/student/awareness" className="hover:text-white">
                  Awareness Hub
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Campus Safety Desk</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>Safety Office: [Campus Admin Building Placeholder]</li>
              <li>Email: safety-desk@university.edu (Placeholder)</li>
              <li>Helpline: Verify with your University Security Office</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Sentra Campus Safety &amp; Incident Reporting System.</p>
          <p>Designed for safer university communities.</p>
        </div>
      </div>
    </footer>
  );
}
