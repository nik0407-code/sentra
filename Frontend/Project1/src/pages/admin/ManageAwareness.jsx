import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Loader2,
  Megaphone,
  Pencil,
  PlusSquare,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import useFetchData from '../../hooks/useFetchData';
import awarenessService from '../../services/awarenessService';
import useToast from '../../hooks/useToast';
import { AWARENESS_CATEGORIES } from '../../utils/constants';
import {
  AWARENESS_MEDIA_LIMITS,
  formatDate,
  formatFileSize,
  getAwarenessMediaInfo,
  getErrorMessage,
  validateAwarenessMediaFile,
} from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import SearchBar from '../../components/SearchBar';
import FilterDropdown from '../../components/FilterDropdown';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import FormTextarea from '../../components/FormTextarea';
import AwarenessMedia from '../../components/AwarenessMedia';
import EmergencyHelplines from '../../components/EmergencyHelplines';
import { SkeletonCard } from '../../components/Loading';

export default function ManageAwareness() {
  const { toast } = useToast();
  const editFileRef = useRef(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [editPost, setEditPost] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', category: '' });
  const [replacementFile, setReplacementFile] = useState(null);
  const [replacementType, setReplacementType] = useState('');
  const [replacementPreview, setReplacementPreview] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetcher = useCallback(async () => {
    const res = await awarenessService.getAllAwareness();
    return res?.awarenessPosts || [];
  }, []);

  const { data: posts, loading, error, reload } = useFetchData(fetcher, {
    initialData: [],
    errorMessage: 'Failed to fetch awareness posts.',
  });

  useEffect(() => {
    return () => {
      if (replacementPreview) URL.revokeObjectURL(replacementPreview);
    };
  }, [replacementPreview]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesSearch =
        !q ||
        post.title?.toLowerCase().includes(q) ||
        post.description?.toLowerCase().includes(q);
      const matchesCategory = !categoryFilter || post.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [posts, search, categoryFilter]);

  const openEditModal = (post) => {
    setEditPost(post);
    setEditForm({
      title: post.title || '',
      description: post.description || '',
      category: post.category || '',
    });
    setReplacementFile(null);
    setReplacementType('');
    if (replacementPreview) {
      URL.revokeObjectURL(replacementPreview);
      setReplacementPreview('');
    }
    if (editFileRef.current) editFileRef.current.value = '';
  };

  const handleMediaFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateAwarenessMediaFile(file);
    if (!validation.valid) {
      toast.error(validation.error);
      if (editFileRef.current) editFileRef.current.value = '';
      return;
    }

    if (replacementPreview) URL.revokeObjectURL(replacementPreview);
    setReplacementFile(file);
    setReplacementType(validation.mediaType);
    setReplacementPreview(URL.createObjectURL(file));
  };

  const handleClearReplacement = () => {
    if (replacementPreview) URL.revokeObjectURL(replacementPreview);
    setReplacementFile(null);
    setReplacementType('');
    setReplacementPreview('');
    if (editFileRef.current) editFileRef.current.value = '';
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.title.trim() || !editForm.description.trim() || !editForm.category) {
      toast.warning('Title, category, and description are required.');
      return;
    }

    setSavingEdit(true);
    try {
      const formData = new FormData();
      formData.append('title', editForm.title.trim());
      formData.append('description', editForm.description.trim());
      formData.append('category', editForm.category);
      if (replacementFile) {
        formData.append('video', replacementFile);
      }

      const data = await awarenessService.updateAwareness(editPost._id, formData);
      toast.success(data?.message || 'Awareness post updated successfully.');
      setEditPost(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update awareness post.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const data = await awarenessService.deleteAwareness(deleteTarget._id);
      toast.success(data?.message || 'Awareness post deleted successfully.');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete awareness post.'));
    } finally {
      setDeleting(false);
    }
  };

  const existingMedia = getAwarenessMediaInfo(editPost);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Awareness Management"
        subtitle="Create, update, and remove campus safety awareness image and video posts."
        action={
          <Link
            to="/admin/awareness/create"
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <PlusSquare className="h-4 w-4" />
            <span>Create Awareness</span>
          </Link>
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search awareness posts..."
        />
        <FilterDropdown
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={AWARENESS_CATEGORIES}
          allLabel="All Categories"
        />
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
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
      ) : filteredPosts.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title={posts.length === 0 ? 'No awareness posts created yet' : 'No matching posts'}
          description="Publish safety images or video briefings to educate students on campus safety and prevention."
          action={
            <Link
              to="/admin/awareness/create"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white"
            >
              <PlusSquare className="h-4 w-4" />
              <span>Create Awareness Post</span>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filteredPosts.map((post) => {
            const media = getAwarenessMediaInfo(post);
            return (
              <article
                key={post._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <AwarenessMedia
                  url={media.url}
                  mediaType={media.mediaType}
                  title={post.title}
                />

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-semibold text-[#2563EB]">
                        {post.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(post.createdAt)}
                      </span>
                    </div>
                    <h2 className="mt-3 text-lg font-bold text-[#14243A]">{post.title}</h2>
                    <p className="mt-1.5 text-sm text-[#64748B]">{post.description}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(post)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#14243A] hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(post)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <EmergencyHelplines />

      <Modal
        isOpen={Boolean(editPost)}
        onClose={() => !savingEdit && setEditPost(null)}
        title="Edit Awareness Post"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <FormInput
            id="edit-awareness-title"
            label="Title"
            required
            value={editForm.title}
            onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
          />

          <FormSelect
            id="edit-awareness-category"
            label="Category"
            required
            value={editForm.category}
            onChange={(e) => setEditForm((prev) => ({ ...prev, category: e.target.value }))}
            options={AWARENESS_CATEGORIES}
            placeholder="Select category"
          />

          <FormTextarea
            id="edit-awareness-description"
            label="Description"
            required
            rows={3}
            value={editForm.description}
            onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))}
          />

          <div className="space-y-2">
            <label htmlFor="edit-awareness-media" className="block text-sm font-medium text-[#1E293B]">
              Replace Media (Optional — Images up to 10 MB, Videos up to 100 MB)
            </label>
            <input
              ref={editFileRef}
              id="edit-awareness-media"
              type="file"
              accept={AWARENESS_MEDIA_LIMITS.ACCEPT_ATTR}
              onChange={handleMediaFileChange}
              className="block w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#1E293B]"
            />
            {replacementFile && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs">
                <span className="truncate font-medium text-[#14243A]">
                  {replacementFile.name} ({formatFileSize(replacementFile.size)})
                </span>
                <button
                  type="button"
                  onClick={handleClearReplacement}
                  className="font-semibold text-[#DC2626] hover:underline"
                >
                  Clear
                </button>
              </div>
            )}
            <AwarenessMedia
              url={replacementPreview || existingMedia.url}
              mediaType={replacementType || existingMedia.mediaType}
              title={editForm.title || 'Awareness preview'}
              className="mt-2 overflow-hidden rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => setEditPost(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        variant="danger"
        title="Delete Awareness Post"
        description={`Are you sure you want to delete "${deleteTarget?.title || 'this post'}"? This will also remove its media from Cloudinary.`}
        confirmText="Delete Post"
      />
    </div>
  );
}
