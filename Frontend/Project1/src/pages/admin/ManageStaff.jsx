import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import useFetchData from '../../hooks/useFetchData';
import useToast from '../../hooks/useToast';
import userService from '../../services/userService';
import incidentService from '../../services/incidentService';
import { INCIDENT_STATUS, ROLES } from '../../utils/constants';
import { formatDate, getErrorMessage } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import SearchBar from '../../components/SearchBar';
import DataTable from '../../components/DataTable';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import FormInput from '../../components/FormInput';
import { SkeletonCard } from '../../components/Loading';

const INITIAL_STAFF_FORM = {
  name: '',
  email: '',
  password: '',
};

export default function ManageStaff() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');

  // Add Staff Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState(INITIAL_STAFF_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [formServerError, setFormServerError] = useState('');
  const [creating, setCreating] = useState(false);

  // Remove Staff Dialog state
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removeError, setRemoveError] = useState('');
  const [removing, setRemoving] = useState(false);

  const fetcher = useCallback(async () => {
    const [staffRes, incRes] = await Promise.all([
      userService.getAllStaff(),
      incidentService.getAllIncidents().catch(() => ({ incidents: [] })),
    ]);
    return {
      staff: (staffRes?.staff || []).filter((u) => u.role === ROLES.STAFF),
      incidents: incRes?.incidents || [],
    };
  }, []);

  const { data, loading, error, reload } = useFetchData(fetcher, {
    initialData: { staff: [], incidents: [] },
    errorMessage: 'Failed to fetch staff members.',
  });

  const staff = data.staff;
  const incidents = data.incidents;

  const assignmentCounts = useMemo(() => {
    const map = {};
    incidents.forEach((inc) => {
      const staffId = inc.assignedTo?._id || inc.assignedTo;
      if (!staffId) return;
      if (!map[staffId]) {
        map[staffId] = { total: 0, active: 0, resolved: 0 };
      }
      map[staffId].total += 1;
      if (inc.status === INCIDENT_STATUS.RESOLVED) {
        map[staffId].resolved += 1;
      } else if (inc.status !== INCIDENT_STATUS.REJECTED) {
        map[staffId].active += 1;
      }
    });
    return map;
  }, [incidents]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter(
      (member) =>
        !q ||
        member.name?.toLowerCase().includes(q) ||
        member.email?.toLowerCase().includes(q)
    );
  }, [staff, search]);

  const openAddModal = () => {
    setStaffForm(INITIAL_STAFF_FORM);
    setFormErrors({});
    setFormServerError('');
    setShowPassword(false);
    setAddModalOpen(true);
  };

  const closeAddModal = () => {
    if (creating) return;
    setAddModalOpen(false);
  };

  const handleStaffFieldChange = (field) => (e) => {
    setStaffForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (formServerError) {
      setFormServerError('');
    }
  };

  const validateAddStaff = () => {
    const nextErrors = {};
    if (!staffForm.name.trim()) {
      nextErrors.name = 'Full name is required.';
    }
    if (!staffForm.email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(staffForm.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!staffForm.password) {
      nextErrors.password = 'Temporary password is required.';
    } else if (staffForm.password.length < 6) {
      nextErrors.password = 'Temporary password must be at least 6 characters.';
    }

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleAddStaffSubmit = async (e) => {
    e.preventDefault();
    setFormServerError('');
    if (!validateAddStaff()) return;

    setCreating(true);
    try {
      const res = await userService.createStaff({
        name: staffForm.name.trim(),
        email: staffForm.email.trim().toLowerCase(),
        password: staffForm.password,
      });
      toast.success(res?.message || 'Staff member added successfully.');
      setAddModalOpen(false);
      setStaffForm(INITIAL_STAFF_FORM);
      reload();
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to add staff member.');
      setFormServerError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  };

  const openRemoveDialog = (member) => {
    setRemoveError('');
    setRemoveTarget(member);
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    setRemoveError('');
    try {
      const res = await userService.deleteStaff(removeTarget._id);
      toast.success(res?.message || 'Staff member removed successfully.');
      setRemoveTarget(null);
      reload();
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to remove staff member.');
      setRemoveError(msg);
      toast.error(msg);
    } finally {
      setRemoving(false);
    }
  };

  const removeTargetCounts = removeTarget
    ? assignmentCounts[removeTarget._id] || { total: 0, active: 0, resolved: 0 }
    : { total: 0, active: 0, resolved: 0 };

  const columns = [
    {
      key: 'name',
      label: 'Staff Member',
      render: (row) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14243A] text-xs font-bold text-white">
            {(row.name || 'S').charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="font-semibold text-[#14243A]">{row.name}</p>
            <p className="text-xs text-[#64748B]">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (row) => (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold uppercase text-[#2563EB]">
          <Shield className="h-3 w-3" />
          {row.role}
        </span>
      ),
    },
    {
      key: 'assignedCount',
      label: 'Assigned Incidents',
      render: (row) => {
        const counts = assignmentCounts[row._id] || { total: 0, active: 0, resolved: 0 };
        return (
          <div className="text-xs">
            <span className="font-semibold text-[#14243A]">{counts.total} total</span>
            <span className="text-[#64748B]">
              {' '}
              ({counts.active} active, {counts.resolved} resolved)
            </span>
          </div>
        );
      },
    },
    {
      key: 'createdAt',
      label: 'Joined',
      render: (row) => <span className="text-xs text-[#64748B]">{formatDate(row.createdAt)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <button
          type="button"
          onClick={() => openRemoveDialog(row)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-red-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Remove</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Staff"
        subtitle="Directory of campus safety staff responders and their caseloads."
        action={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Staff</span>
          </button>
        }
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search staff by name or email..."
        />
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <SkeletonCard key={n} />
          ))}
        </div>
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
      ) : filteredStaff.length === 0 ? (
        <EmptyState
          icon={Users}
          title={staff.length === 0 ? 'No staff members found' : 'No matching staff'}
          description={
            staff.length === 0
              ? 'Add a campus safety staff account so incidents can be assigned.'
              : 'Try adjusting your search query.'
          }
          action={
            staff.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <UserPlus className="h-4 w-4" />
                <span>Add Staff</span>
              </button>
            )
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredStaff}
          renderMobileCard={(row) => {
            const counts = assignmentCounts[row._id] || { total: 0, active: 0, resolved: 0 };
            return (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#14243A]">{row.name}</p>
                  <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold uppercase text-[#2563EB]">
                    {row.role}
                  </span>
                </div>
                <p className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Mail className="h-3.5 w-3.5" />
                  {row.email}
                </p>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <p className="text-xs text-[#1E293B]">
                    Assigned: <strong>{counts.total}</strong> ({counts.active} active,{' '}
                    {counts.resolved} resolved)
                  </p>
                  <button
                    type="button"
                    onClick={() => openRemoveDialog(row)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            );
          }}
        />
      )}

      {/* Add Staff Modal */}
      <Modal isOpen={addModalOpen} onClose={closeAddModal} title="Add Staff Member">
        <form onSubmit={handleAddStaffSubmit} className="space-y-4" noValidate>
          <p className="text-xs text-[#64748B]">
            Create a new campus safety staff responder account. The staff role is assigned
            automatically.
          </p>

          {formServerError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
            >
              {formServerError}
            </div>
          )}

          <FormInput
            id="staff-name"
            label="Full Name"
            type="text"
            required
            value={staffForm.name}
            onChange={handleStaffFieldChange('name')}
            error={formErrors.name}
            placeholder="Jordan Taylor"
          />

          <FormInput
            id="staff-email"
            label="Email Address"
            type="email"
            required
            value={staffForm.email}
            onChange={handleStaffFieldChange('email')}
            error={formErrors.email}
            placeholder="jordan.safety@university.edu"
          />

          <FormInput
            id="staff-password"
            label="Temporary Password"
            type={showPassword ? 'text' : 'password'}
            required
            value={staffForm.password}
            onChange={handleStaffFieldChange('password')}
            error={formErrors.password}
            placeholder="Minimum 6 characters"
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#14243A]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={creating}
              onClick={closeAddModal}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-[#1E293B] hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              <span>{creating ? 'Adding...' : 'Add Staff'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Remove Staff Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
        loading={removing}
        variant="danger"
        title="Remove Staff Member"
        description={`Are you sure you want to remove ${removeTarget?.name || 'this staff member'} (${removeTarget?.email || ''})?`}
        confirmText="Remove Staff"
      >
        {removeTargetCounts.total > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-[#14243A]">
            <p className="font-semibold">
              {removeTargetCounts.total} incident
              {removeTargetCounts.total === 1 ? ' is' : 's are'} currently assigned to this staff
              member.
            </p>
            <p className="mt-1 text-[#64748B]">
              Reassign their incidents in{' '}
              <Link
                to="/admin/assign"
                onClick={() => setRemoveTarget(null)}
                className="font-semibold text-[#2563EB] hover:underline"
              >
                Assign Incidents
              </Link>{' '}
              before removing this account.
            </p>
          </div>
        )}

        {removeError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]"
          >
            {removeError}
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
