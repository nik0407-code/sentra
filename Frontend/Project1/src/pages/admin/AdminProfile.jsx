import PageHeader from '../../components/PageHeader';
import ProfileSettings from '../../components/ProfileSettings';

export default function AdminProfile() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Profile"
        subtitle="View administrator account details and manage email or password security."
      />
      <ProfileSettings />
    </div>
  );
}
