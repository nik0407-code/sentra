import PageHeader from '../../components/PageHeader';
import ProfileSettings from '../../components/ProfileSettings';

export default function StudentProfile() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Profile"
        subtitle="View your student account details and manage your email or password."
      />
      <ProfileSettings />
    </div>
  );
}
