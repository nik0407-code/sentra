import PageHeader from '../../components/PageHeader';
import ProfileSettings from '../../components/ProfileSettings';

export default function StaffProfile() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Profile"
        subtitle="View your staff responder details and update your email or password."
      />
      <ProfileSettings />
    </div>
  );
}
