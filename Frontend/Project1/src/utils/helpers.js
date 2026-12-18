import { INCIDENT_STATUS, ROLE_DASHBOARDS } from './constants';

/**
 * Normalize user ID across login (`id`) and MongoDB (`_id`) shapes.
 */
export function getUserId(user) {
  return user?.id || user?._id || '';
}

/**
 * Resolve the default dashboard route for a given role.
 */
export function getDashboardPathByRole(role) {
  return ROLE_DASHBOARDS[role] || '/login';
}

/**
 * Extract a user-friendly error message from an Axios error or Error instance.
 */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  return (
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    fallback
  );
}

/**
 * Format an ISO date string or Date object into a readable date.
 */
export function formatDate(dateInput) {
  if (!dateInput) return 'N/A';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'N/A';

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

/**
 * Format an ISO date string or Date object into date + time.
 */
export function formatDateTime(dateInput) {
  if (!dateInput) return 'N/A';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'N/A';

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/**
 * Compute counts for each backend incident status.
 */
export function computeIncidentStats(incidents = []) {
  return incidents.reduce(
    (acc, item) => {
      acc.total += 1;
      if (item.status === INCIDENT_STATUS.PENDING) acc.pending += 1;
      else if (item.status === INCIDENT_STATUS.IN_PROGRESS) acc.inProgress += 1;
      else if (item.status === INCIDENT_STATUS.RESOLVED) acc.resolved += 1;
      else if (item.status === INCIDENT_STATUS.REJECTED) acc.rejected += 1;
      return acc;
    },
    { total: 0, pending: 0, inProgress: 0, resolved: 0, rejected: 0 }
  );
}

/**
 * Group incidents by category sorted by descending count.
 */
export function getCategoryBreakdown(incidents = []) {
  const counts = {};
  incidents.forEach((item) => {
    const key = item.category || 'Other';
    counts[key] = (counts[key] || 0) + 1;
  });

  return Object.entries(counts)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Capitalize the first character of a string.
 */
export function capitalize(value) {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Truncate text cleanly when it exceeds maxLength.
 */
export function truncateText(text, maxLength = 120) {
  if (!text || text.length <= maxLength) return text || '';
  return `${text.slice(0, maxLength).trim()}...`;
}

export const AWARENESS_MEDIA_LIMITS = {
  IMAGE_EXTENSIONS: ['jpg', 'jpeg', 'png', 'webp'],
  IMAGE_MIMES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  VIDEO_EXTENSIONS: ['mp4', 'mov', 'avi'],
  VIDEO_MIMES: ['video/mp4', 'video/quicktime', 'video/x-msvideo'],
  MAX_IMAGE_BYTES: 10 * 1024 * 1024, // 10 MB
  MAX_VIDEO_BYTES: 100 * 1024 * 1024, // 100 MB
  ACCEPT_ATTR:
    '.jpg,.jpeg,.png,.webp,.mp4,.mov,.avi,image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/x-msvideo',
};

/**
 * Format byte count into a human-readable KB / MB string.
 */
export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validate an image or video file for Awareness posts.
 */
export function validateAwarenessMediaFile(file) {
  if (!file) {
    return { valid: false, error: 'Please select an image or video file.' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const mime = file.type?.toLowerCase() || '';

  const isImage =
    AWARENESS_MEDIA_LIMITS.IMAGE_EXTENSIONS.includes(ext) &&
    (!mime || AWARENESS_MEDIA_LIMITS.IMAGE_MIMES.includes(mime));

  const isVideo =
    AWARENESS_MEDIA_LIMITS.VIDEO_EXTENSIONS.includes(ext) &&
    (!mime || AWARENESS_MEDIA_LIMITS.VIDEO_MIMES.includes(mime));

  if (!isImage && !isVideo) {
    return {
      valid: false,
      error:
        'Unsupported file format. Allowed images: JPG, JPEG, PNG, WEBP. Allowed videos: MP4, MOV, AVI.',
    };
  }

  if (isImage && file.size > AWARENESS_MEDIA_LIMITS.MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Image file size must not exceed 10 MB.',
    };
  }

  if (isVideo && file.size > AWARENESS_MEDIA_LIMITS.MAX_VIDEO_BYTES) {
    return {
      valid: false,
      error: 'Video file size must not exceed 100 MB.',
    };
  }

  return {
    valid: true,
    mediaType: isImage ? 'image' : 'video',
  };
}

/**
 * Resolve media URL and type cleanly for both legacy and new awareness records.
 */
export function getAwarenessMediaInfo(post) {
  const url = post?.mediaUrl || post?.videoUrl || '';
  if (post?.mediaType === 'image' || post?.mediaType === 'video') {
    return { url, mediaType: post.mediaType };
  }
  const isImageUrl = /\.(jpg|jpeg|png|webp)(\?|$)/i.test(url);
  return { url, mediaType: isImageUrl ? 'image' : 'video' };
}

export const INCIDENT_ATTACHMENT_LIMITS = {
  MAX_FILES: 5,
  ACCEPT_ATTR:
    '.jpg,.jpeg,.png,.webp,.pdf,.mp4,.mp3,image/jpeg,image/png,image/webp,application/pdf,video/mp4,audio/mpeg,audio/mp3',
  RULES: [
    {
      fileType: 'image',
      exts: ['jpg', 'jpeg', 'png', 'webp'],
      mimes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
      maxBytes: 10 * 1024 * 1024,
      maxLabel: '10 MB',
    },
    {
      fileType: 'pdf',
      exts: ['pdf'],
      mimes: ['application/pdf'],
      maxBytes: 10 * 1024 * 1024,
      maxLabel: '10 MB',
    },
    {
      fileType: 'audio',
      exts: ['mp3'],
      mimes: ['audio/mpeg', 'audio/mp3'],
      maxBytes: 20 * 1024 * 1024,
      maxLabel: '20 MB',
    },
    {
      fileType: 'video',
      exts: ['mp4'],
      mimes: ['video/mp4'],
      maxBytes: 100 * 1024 * 1024,
      maxLabel: '100 MB',
    },
  ],
};

/**
 * Validate a single incident attachment file (JPG, JPEG, PNG, PDF, MP4, MP3).
 */
export function validateIncidentAttachmentFile(file) {
  if (!file) {
    return { valid: false, error: 'Invalid file.' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const mime = file.type?.toLowerCase() || '';

  const matchedRule = INCIDENT_ATTACHMENT_LIMITS.RULES.find(
    (rule) => rule.exts.includes(ext) && (!mime || rule.mimes.includes(mime))
  );

  if (!matchedRule) {
    return {
      valid: false,
      error: `"${file.name}" is not supported. Allowed: JPG, JPEG, PNG, WEBP, PDF, MP4, MP3.`,
    };
  }

  if (file.size > matchedRule.maxBytes) {
    return {
      valid: false,
      error: `"${file.name}" exceeds the ${matchedRule.maxLabel} limit for ${matchedRule.fileType} files.`,
    };
  }

  return { valid: true, fileType: matchedRule.fileType };
}

/**
 * Return the incident's reference ID or a deterministic fallback for legacy records.
 */
export function getIncidentReferenceId(incident) {
  if (incident?.referenceId) return incident.referenceId;
  if (!incident?._id) return 'N/A';
  const yr = incident.createdAt
    ? new Date(incident.createdAt).getFullYear()
    : new Date().getFullYear();
  return `SN-${yr}-${String(incident._id).slice(-6).toUpperCase()}`;
}

/**
 * Resolve whether an incident was submitted by a student or staff member.
 */
export function getIncidentReporterRole(incident) {
  if (incident?.reporterRole === 'staff' || incident?.reporterRole === 'student') {
    return incident.reporterRole;
  }
  return incident?.reportedBy?.role === 'staff' ? 'staff' : 'student';
}
