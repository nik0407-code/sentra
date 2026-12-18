import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useFetchData from '../../hooks/useFetchData';
import incidentService from '../../services/incidentService';
import { ROLES } from '../../utils/constants';
import PageHeader from '../../components/PageHeader';
import Loading from '../../components/Loading';
import IncidentDetailsView from '../../components/IncidentDetailsView';

export default function IncidentDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const backPath = user?.role === ROLES.STAFF ? '/staff/my-incidents' : '/student/incidents';

  const fetcher = useCallback(async () => {
    const res = await incidentService.getIncidentById(id);
    return res?.incident || null;
  }, [id]);

  const { data: incident, loading, error, reload } = useFetchData(fetcher, {
    initialData: null,
    errorMessage: 'Failed to load incident details.',
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Incident Details"
        subtitle="Full report information, assigned staff, and status update history."
        action={
          <Link
            to={backPath}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#14243A] hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to My Incidents</span>
          </Link>
        }
      />

      {loading ? (
        <Loading message="Loading incident details..." />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626]" />
          <p className="mt-2 text-sm font-semibold text-[#14243A]">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#14243A] px-4 py-2 text-sm font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <IncidentDetailsView incident={incident} />
      )}
    </div>
  );
}
