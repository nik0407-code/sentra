import { useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Music,
  Paperclip,
  Video,
} from 'lucide-react';
import incidentService from '../services/incidentService';
import useToast from '../hooks/useToast';
import { formatFileSize, getErrorMessage } from '../utils/helpers';

function getAttachmentType(att) {
  if (att?.fileType) return att.fileType;
  const mime = (att?.mimeType || '').toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('audio/') || /\.mp3(\?|$)/i.test(att?.url || '')) return 'audio';
  return 'video';
}

export default function IncidentAttachments({ attachments = [], incidentId = '' }) {
  const { toast } = useToast();
  const [busyKey, setBusyKey] = useState('');

  if (!Array.isArray(attachments) || attachments.length === 0) {
    return null;
  }

  const handleOpenOrDownload = async (att, name, download = false) => {
    if (!incidentId || !att?._id) {
      if (att?.url) {
        window.open(att.url, '_blank', 'noopener,noreferrer');
      }
      return;
    }

    const opKey = `${att._id}-${download ? 'dl' : 'open'}`;
    setBusyKey(opKey);
    try {
      const rawBlob = await incidentService.fetchAttachmentBlob(
        incidentId,
        att._id,
        download
      );
      const typedBlob = new Blob([rawBlob], {
        type: att.mimeType || 'application/pdf',
      });
      const blobUrl = URL.createObjectURL(typedBlob);

      if (download) {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = name;
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
      }

      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to load attachment.'));
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="space-y-3 border-t border-slate-100 pt-4">
      <div className="flex items-center gap-2">
        <Paperclip className="h-4 w-4 text-[#2563EB]" />
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
          Supporting Evidence &amp; Attachments ({attachments.length})
        </h3>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {attachments.map((att, index) => {
          const type = getAttachmentType(att);
          const key = att._id || `${att.url}-${index}`;
          const name = att.originalName || `Attachment ${index + 1}`;

          if (type === 'image') {
            return (
              <div
                key={key}
                className="overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]"
              >
                <a href={att.url} target="_blank" rel="noopener noreferrer" className="block bg-[#14243A]">
                  <img
                    src={att.url}
                    alt={name}
                    className="h-44 w-full object-cover transition-opacity hover:opacity-90"
                    loading="lazy"
                  />
                </a>
                <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <ImageIcon className="h-4 w-4 shrink-0 text-[#2563EB]" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#14243A]">{name}</p>
                      <p className="text-[11px] text-[#64748B]">
                        Image &bull; {formatFileSize(att.size)}
                      </p>
                    </div>
                  </div>
                  <a
                    href={att.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#14243A] hover:bg-slate-50"
                  >
                    <ExternalLink className="h-3 w-3" />
                    <span>Open</span>
                  </a>
                </div>
              </div>
            );
          }

          if (type === 'video') {
            return (
              <div
                key={key}
                className="overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] sm:col-span-2"
              >
                <div className="bg-[#14243A]">
                  <video
                    controls
                    preload="metadata"
                    src={att.url}
                    className="max-h-72 w-full object-contain"
                  >
                    Your browser does not support embedded videos.
                  </video>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <Video className="h-4 w-4 shrink-0 text-[#2563EB]" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#14243A]">{name}</p>
                      <p className="text-[11px] text-[#64748B]">
                        MP4 Video &bull; {formatFileSize(att.size)}
                      </p>
                    </div>
                  </div>
                  <a
                    href={att.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#14243A] hover:bg-slate-50"
                  >
                    <Download className="h-3 w-3" />
                    <span>Open</span>
                  </a>
                </div>
              </div>
            );
          }

          if (type === 'audio') {
            return (
              <div
                key={key}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:col-span-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                      <Music className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#14243A]">{name}</p>
                      <p className="text-[11px] text-[#64748B]">
                        MP3 Audio Recording &bull; {formatFileSize(att.size)}
                      </p>
                    </div>
                  </div>
                  <a
                    href={att.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#14243A] hover:bg-slate-50"
                  >
                    <Download className="h-3 w-3" />
                    <span>Download</span>
                  </a>
                </div>
                <audio controls preload="metadata" src={att.url} className="w-full">
                  Your browser does not support audio playback.
                </audio>
              </div>
            );
          }

          // PDF document
          const openingPdf = busyKey === `${att._id}-open`;
          const downloadingPdf = busyKey === `${att._id}-dl`;

          return (
            <div
              key={key}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:col-span-2"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-[#DC2626]">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#14243A]">{name}</p>
                  <p className="text-[11px] text-[#64748B]">
                    PDF Document &bull; {formatFileSize(att.size)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(busyKey)}
                  onClick={() => handleOpenOrDownload(att, name, false)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {openingPdf ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <ExternalLink className="h-3 w-3" />
                  )}
                  <span>Open PDF</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyKey)}
                  onClick={() => handleOpenOrDownload(att, name, true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#14243A] hover:bg-slate-50 disabled:opacity-60"
                >
                  {downloadingPdf ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Download className="h-3 w-3" />
                  )}
                  <span>Download</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
