import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Upload, Video } from 'lucide-react';
import awarenessService from '../../services/awarenessService';
import useToast from '../../hooks/useToast';
import { AWARENESS_CATEGORIES } from '../../utils/constants';
import { getErrorMessage } from '../../utils/helpers';
import PageHeader from '../../components/PageHeader';
import FormInput from '../../components/FormInput';
import FormSelect from '../../components/FormSelect';
import FormTextarea from '../../components/FormTextarea';

const ALLOWED_EXTENSIONS = ['mp4', 'mov', 'avi'];
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export default function CreateAwareness() {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [videoPreviewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setErrors((prev) => ({
        ...prev,
        video: 'Only .mp4, .mov, or .avi video formats are supported.',
      }));
      return;
    }

    if (file.size > MAX_VIDEO_BYTES) {
      setErrors((prev) => ({
        ...prev,
        video: 'Video file size must not exceed 100 MB.',
      }));
      return;
    }

    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, video: '' }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!title.trim()) nextErrors.title = 'Title is required.';
    if (!category) nextErrors.category = 'Category is required.';
    if (!description.trim()) nextErrors.description = 'Description is required.';
    if (!videoFile) nextErrors.video = 'Please upload a video file.';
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
      formData.append('video', videoFile);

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
        subtitle="Upload an educational safety video with title, category, and description."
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
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
            placeholder="e.g., Campus Anti-Ragging Policy Briefing"
          />

          <FormSelect
            id="awareness-category"
            label="Category"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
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
            onChange={(e) => setDescription(e.target.value)}
            error={errors.description}
            placeholder="Summarize key safety takeaways for students and staff..."
          />

          <div className="space-y-1.5">
            <label htmlFor="awareness-video" className="block text-sm font-medium text-[#1E293B]">
              Awareness Video <span className="text-[#DC2626]">*</span>
            </label>
            <label
              htmlFor="awareness-video"
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] px-6 py-8 text-center transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]/40"
            >
              <Upload className="h-7 w-7 text-[#2563EB]" />
              <p className="mt-2 text-sm font-semibold text-[#14243A]">
                {videoFile ? videoFile.name : 'Click to select a video file'}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Supported formats: MP4, MOV, AVI (Max 100 MB)
              </p>
              <input
                id="awareness-video"
                type="file"
                accept=".mp4,.mov,.avi,video/mp4,video/quicktime,video/x-msvideo"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {errors.video && <p className="text-xs font-medium text-[#DC2626]">{errors.video}</p>}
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
              <span>{submitting ? 'Uploading Video...' : 'Publish Awareness'}</span>
            </button>
          </div>
        </form>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">
            Video Preview
          </h2>
          {videoPreviewUrl ? (
            <video
              controls
              src={videoPreviewUrl}
              className="mt-4 aspect-video w-full rounded-xl bg-[#14243A]"
            />
          ) : (
            <div className="mt-4 flex aspect-video flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] text-[#64748B]">
              <Video className="h-8 w-8 text-slate-400" />
              <p className="mt-2 text-xs">Select a video file to preview it here.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
