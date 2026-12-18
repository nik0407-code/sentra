export const ROLES = {
  STUDENT: 'student',
  STAFF: 'staff',
  ADMIN: 'admin',
};

export const ROLE_DASHBOARDS = {
  [ROLES.STUDENT]: '/student/dashboard',
  [ROLES.STAFF]: '/staff/dashboard',
  [ROLES.ADMIN]: '/admin/dashboard',
};

// Exact enum from backend/models/Incident.js
export const INCIDENT_CATEGORIES = [
  'Ragging',
  'Bullying',
  'Harassment',
  'Theft',
  'Violence',
  'Property Damage',
  'Other',
];

// Exact enum from backend/models/Incident.js
export const INCIDENT_STATUSES = [
  'Pending',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const INCIDENT_STATUS = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
};

// Exact enum from backend/models/Incident.js
export const INCIDENT_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

// Exact enum from backend/models/Awareness.js
export const AWARENESS_CATEGORIES = [
  'Anti-Ragging',
  'Cyber Safety',
  'Mental Health',
  'Campus Safety',
  'General Awareness',
];

export const STORAGE_KEYS = {
  TOKEN: 'sentra_token',
  USER: 'sentra_user',
};
