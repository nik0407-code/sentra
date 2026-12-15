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
