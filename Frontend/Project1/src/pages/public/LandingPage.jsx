import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FilePlus2,
  HeartHandshake,
  Lock,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import useAuth from '../../hooks/useAuth';
import { AWARENESS_CATEGORIES, INCIDENT_CATEGORIES, ROLES } from '../../utils/constants';
import { getDashboardPathByRole } from '../../utils/helpers';

const PUBLIC_NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Safety Resources', href: '#resources' },
];

const TRUST_PILLARS = [
  {
    icon: Lock,
    title: 'Confidential Reporting',
    description:
      'Reports are scoped strictly to authorized campus safety personnel and the reporting student.',
  },
  {
    icon: Eye,
    title: 'Transparent Tracking',
    description:
      'Follow every status update from Pending to In Progress and Resolved with timestamped remarks.',
  },
  {
    icon: HeartHandshake,
    title: 'Campus Support',
    description:
      'Dedicated staff responders review assigned cases and coordinate timely interventions.',
  },
  {
    icon: BookOpen,
    title: 'Awareness & Prevention',
    description:
      'Educational video resources covering anti-ragging, cyber safety, mental health, and campus safety.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    icon: FilePlus2,
    title: 'Report an Incident',
    description:
      'Submit structured details including category, campus location, date, and what occurred.',
  },
  {
    step: '02',
    icon: ClipboardCheck,
    title: 'Track Your Report',
    description:
      'Monitor assignment and live status updates in your personal dashboard timeline.',
  },
  {
    step: '03',
    icon: UserCheck,
    title: 'Get Support',
    description:
      'Campus safety staff investigate, leave official remarks, and guide resolution.',
  },
];

const PLATFORM_FEATURES = [
  {
    title: 'Secure Incident Reporting',
    description: 'Categorized reporting for ragging, bullying, harassment, theft, violence, and property damage.',
    icon: ShieldCheck,
  },
  {
    title: 'Real-Time Incident Tracking',
    description: 'Clear status badges and chronological audit logs for full accountability.',
    icon: ClipboardCheck,
  },
  {
    title: 'Campus Safety Awareness',
    description: 'Curated safety videos and prevention resources accessible across all user roles.',
    icon: BookOpen,
  },
  {
    title: 'Staff Response Workflow',
    description: 'Dedicated staff portal to inspect assigned cases and log verified status remarks.',
    icon: UserCheck,
  },
  {
    title: 'Admin Management Console',
    description: 'Campus-wide oversight to assign responders, monitor metrics, and publish awareness.',
    icon: Users,
  },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  const reportTarget = isAuthenticated
    ? user?.role === ROLES.ADMIN
      ? '/admin/incidents'
      : user?.role === ROLES.STAFF
        ? '/staff/incidents'
        : '/student/report'
    : '/login';

  const awarenessTarget = isAuthenticated ? '/student/awareness' : '/login';

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#1E293B]">
      <Navbar publicLinks={PUBLIC_NAV_LINKS} />

      <main className="flex-1">
        {/* Hero Section */}
        <section id="home" className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-[#EFF6FF] px-3.5 py-1 text-xs font-semibold text-[#2563EB]">
                <ShieldCheck className="h-4 w-4" />
                University Safety &amp; Incident Response
              </span>

              <h1 className="text-4xl font-extrabold tracking-tight text-[#14243A] sm:text-5xl">
                Your Safety. Your Campus. Your Voice.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg">
                Sentra empowers students to report incidents safely, stay informed, and build a
                safer campus community.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <Link
                  to={reportTarget}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
                >
                  <span>
                    {isAuthenticated && user?.role !== ROLES.STUDENT
                      ? 'Open Dashboard'
                      : 'Report an Incident'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#resources"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#14243A] transition-colors hover:bg-slate-50"
                >
                  <BookOpen className="h-4 w-4 text-[#2563EB]" />
                  <span>Explore Safety Resources</span>
                </a>
              </div>

              {isAuthenticated && (
                <p className="text-xs text-[#64748B]">
                  Signed in as <span className="font-semibold text-[#14243A]">{user?.name}</span>{' '}
                  —{' '}
                  <Link
                    to={getDashboardPathByRole(user?.role)}
                    className="font-semibold text-[#2563EB] hover:underline"
                  >
                    Go to your dashboard
                  </Link>
                </p>
              )}
            </div>

            {/* Clean Campus Safety Visual Panel */}
            <div className="rounded-3xl border border-slate-200 bg-[#14243A] p-6 text-white shadow-xl sm:p-8">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB]">
                    <ShieldCheck className="h-5 w-5 text-white" />
                  </span>
                  <div>
                    <p className="text-sm font-bold">Sentra Safety Operations</p>
                    <p className="text-xs text-slate-300">Structured Campus Incident Workflow</p>
                  </div>
                </div>
                <span className="rounded-full bg-green-500/20 px-2.5 py-1 text-[11px] font-semibold text-green-300">
                  Role-Protected
                </span>
              </div>

              <div className="mt-6 space-y-3.5">
                {[
                  {
                    label: '1. Submit Report',
                    detail: 'Category, campus location, date & description',
                    badge: 'Pending',
                    badgeClass: 'bg-amber-500/20 text-amber-300',
                  },
                  {
                    label: '2. Staff Assigned',
                    detail: 'Admin routes case to designated safety responder',
                    badge: 'In Progress',
                    badgeClass: 'bg-blue-500/25 text-blue-200',
                  },
                  {
                    label: '3. Verified Resolution',
                    detail: 'Official remarks logged to incident timeline',
                    badge: 'Resolved',
                    badgeClass: 'bg-green-500/20 text-green-300',
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#1E3555] p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{row.label}</p>
                      <p className="mt-0.5 text-xs text-slate-300">{row.detail}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${row.badgeClass}`}
                    >
                      {row.badge}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Trust Section */}
        <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              Built for Trust
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#14243A]">
              Why Campuses Rely on Sentra
            </h2>
            <p className="mt-3 text-sm text-[#64748B] sm:text-base">
              Every report follows a structured, accountable path designed to protect student
              privacy while accelerating campus response.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#14243A]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Simple Process
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#14243A]">
                How Sentra Works
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="relative rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#14243A] text-white">
                        <Icon className="h-5 w-5 text-[#2563EB]" />
                      </span>
                      <span className="text-2xl font-extrabold text-slate-300">{item.step}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-[#14243A]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                Platform Capabilities
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#14243A]">
                End-to-End Campus Safety Tools
              </h2>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
            >
              <span>Create your account</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <Icon className="h-5 w-5 text-[#2563EB]" />
                  <h3 className="mt-3 text-base font-semibold text-[#14243A]">{feat.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Informational Platform Overview (No fabricated metrics) */}
        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  System Scope
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#14243A]">
                  Platform Coverage &amp; Workflow Structure
                </h2>
              </div>
              <p className="text-xs text-[#64748B]">
                Informational overview of supported Sentra capabilities
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
                <p className="text-xs font-semibold uppercase text-[#64748B]">
                  Incident Categories
                </p>
                <p className="mt-2 text-2xl font-bold text-[#14243A]">
                  {INCIDENT_CATEGORIES.length}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Structured classifications from Ragging to Property Damage
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
                <p className="text-xs font-semibold uppercase text-[#64748B]">
                  Role Portals
                </p>
                <p className="mt-2 text-2xl font-bold text-[#14243A]">3</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Dedicated Student, Staff, and Admin dashboards
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
                <p className="text-xs font-semibold uppercase text-[#64748B]">
                  Awareness Topics
                </p>
                <p className="mt-2 text-2xl font-bold text-[#14243A]">
                  {AWARENESS_CATEGORIES.length}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Video-supported campus safety education categories
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
                <p className="text-xs font-semibold uppercase text-[#64748B]">
                  Audit Trail
                </p>
                <p className="mt-2 text-2xl font-bold text-[#16A34A]">Timeline</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Every assignment and status update requires an official remark
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Awareness & Safety Resources Section */}
        <section id="resources" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs sm:p-10">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
                  <BookOpen className="h-3.5 w-3.5" />
                  Awareness Hub
                </span>
                <h2 className="text-2xl font-bold text-[#14243A] sm:text-3xl">
                  Campus Safety &amp; Prevention Resources
                </h2>
                <p className="text-sm leading-relaxed text-[#64748B]">
                  Browse verified campus safety briefings and training videos published by your
                  university administration across five core focus areas.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {AWARENESS_CATEGORIES.map((category) => (
                    <span
                      key={category}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#14243A]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                      {category}
                    </span>
                  ))}
                </div>
              </div>

              <div className="shrink-0">
                <Link
                  to={awarenessTarget}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1E3555]"
                >
                  <span>{isAuthenticated ? 'Open Awareness Hub' : 'Sign In to View Videos'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Emergency / Safety Notice Section */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-red-200 bg-red-50/70 p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#DC2626] text-white">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-[#14243A]">
                  Immediate Emergency Guidance
                </h2>
                <p className="text-sm leading-relaxed text-[#1E293B]">
                  If you or someone nearby is in immediate physical danger, do not wait for an
                  online report review. Contact your local emergency services or campus security
                  control room immediately.
                </p>
                <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium text-[#14243A]">
                  <span className="rounded-lg border border-red-200 bg-white px-3 py-1.5">
                    Campus Security Desk: [Verify &amp; configure with University Security]
                  </span>
                  <span className="rounded-lg border border-red-200 bg-white px-3 py-1.5">
                    Medical / Emergency Helpline: [Verify local emergency number]
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer detailed />
    </div>
  );
}
