import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import awarenessService from '../../services/awarenessService';
import useToast from '../../hooks/useToast';
import { AWARENESS_CATEGORIES } from '../../utils/constants';
import {
  AWARENESS_MEDIA_LIMITS,
  formatFileSize,
  getErrorMessage,
  validateAwarenessMediaFile,
} from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import FormTextarea from '../../components/FormTextarea';
import AwarenessMedia from '../../components/AwarenessMedia';

export default function CreateAwareness() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaType, setMediaType] = useState('');
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    };
  }, [mediaPreviewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateAwarenessMediaFile(file);
    if (!validation.valid) {
      setErrors((prev) => ({ ...prev, media: validation.error }));
      toast.error(validation.error);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    setMediaFile(file);
    setMediaType(validation.mediaType);
    setMediaPreviewUrl(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, media: '' }));
  };

  const handleRemoveFile = () => {
    if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    setMediaFile(null);
    setMediaType('');
    setMediaPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validate = () => {
    const nextErrors = {};
    if (!title.trim()) nextErrors.title = 'Title is required.';
    if (!category) nextErrors.category = 'Category is required.';
    if (!description.trim()) nextErrors.description = 'Description is required.';
    if (!mediaFile) nextErrors.media = 'Please upload an image or video file.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('category', category);
      formData.append('description', description.trim());
      formData.append('video', mediaFile);

      const data = await awarenessService.createAwareness(formData);
      toast.success(data?.message || 'Awareness post published successfully.');
      navigate('/admin/awareness');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to publish awareness post.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Create Awareness Post"
        subtitle="Upload an educational safety image or video with title, category, and description."
        action={
          <Link
            to="/admin/awareness"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#14243A] hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Awareness</span>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
          noValidate
        >
          <FormInput
            id="awareness-title"
            label="Post Title"
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
            }}
            error={errors.title}
            placeholder="e.g., Campus Anti-Ragging Policy Briefing"
          />

          <FormSelect
            id="awareness-category"
            label="Category"
            required
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              if (errors.category) setErrors((prev) => ({ ...prev, category: '' }));
            }}
            error={errors.category}
            options={AWARENESS_CATEGORIES}
            placeholder="Select awareness category"
          />

          <FormTextarea
            id="awareness-description"
            label="Description"
            required
            rows={4}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors((prev) => ({ ...prev, description: '' }));
            }}
            error={errors.description}
            placeholder="Summarize key safety takeaways for students and staff..."
          />

          <div className="space-y-2">
            <label htmlFor="awareness-media" className="block text-sm font-medium text-[#1E293B]">
              Awareness Media (Image or Video) <span className="text-[#DC2626]">*</span>
            </label>

            <input
              ref={fileInputRef}
              id="awareness-media"
              type="file"
              accept={AWARENESS_MEDIA_LIMITS.ACCEPT_ATTR}
              onChange={handleFileChange}
              className="sr-only"
            />

            {!mediaFile ? (
              <label
                htmlFor="awareness-media"
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] px-6 py-8 text-center transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]/40"
              >
                <Upload className="h-7 w-7 text-[#2563EB]" />
                <p className="mt-2 text-sm font-semibold text-[#14243A]">
                  Click to select an image or video file
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Images: JPG, JPEG, PNG, WEBP (Max 10 MB) &bull; Videos: MP4, MOV, AVI (Max 100 MB)
                </p>
              </label>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    {mediaType === 'image' ? (
                      <ImageIcon className="h-5 w-5" />
                    ) : (
                      <Video className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#14243A]">
                      {mediaFile.name}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      <span className="font-medium uppercase text-[#2563EB]">{mediaType}</span>{' '}
                      &bull; {formatFileSize(mediaFile.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#14243A] hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Replace</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleRemoveFile}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            )}

            {errors.media && <p className="text-xs font-medium text-[#DC2626]">{errors.media}</p>}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <Link
              to="/admin/awareness"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-[#1E293B] hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              <span>{submitting ? 'Uploading Media...' : 'Publish Awareness'}</span>
            </button>
          </div>
        </form>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">
            Media Preview
          </h2>
          {mediaPreviewUrl ? (
            <div className="mt-4 space-y-2">
              <AwarenessMedia
                url={mediaPreviewUrl}
                mediaType={mediaType}
                title={title || 'Selected awareness media'}
                className="overflow-hidden rounded-xl"
              />
              <p className="text-xs text-[#64748B]">
                {mediaType === 'image' ? 'Image preview' : 'Video preview with playback controls'}
              </p>
            </div>
          ) : (
            <div className="mt-4 flex aspect-video flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] px-4 text-center text-[#64748B]">
              <div className="flex items-center gap-2 text-slate-400">
                <ImageIcon className="h-7 w-7" />
                <Video className="h-7 w-7" />
              </div>
              <p className="mt-2 text-xs">
                Select an image or video file to preview it here before publishing.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
