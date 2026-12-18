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

export const EMERGENCY_HELPLINES = [
  {
    id: 'national-emergency',
    number: '112',
    name: 'National Emergency',
    description:
      'Single pan-India emergency response number for police, medical, fire, and immediate life-safety assistance.',
    category: '24x7 Unified Response',
    iconKey: 'emergency',
    featured: true,
  },
  {
    id: 'women-helpline',
    number: '181',
    name: 'Women Helpline',
    description:
      'Confidential 24-hour support, crisis intervention, and assistance for women facing harassment or distress.',
    iconKey: 'women',
    featured: false,
  },
  {
    id: 'child-helpline',
    number: '1098',
    name: 'Child Helpline',
    description:
      'Dedicated emergency helpline for minors needing immediate care, protection, or rescue support.',
    iconKey: 'child',
    featured: false,
  },
  {
    id: 'cyber-crime',
    number: '1930',
    name: 'Cyber Crime Helpline',
    description:
      'Report online harassment, cyberstalking, blackmail, phishing, and financial cyber fraud incidents.',
    iconKey: 'cyber',
    featured: false,
  },
  {
    id: 'fire-brigade',
    number: '101',
    name: 'Fire Brigade',
    description:
      'Immediate fire emergency dispatch for campus buildings, hostels, laboratories, and electrical hazards.',
    iconKey: 'fire',
    featured: false,
  },
  {
    id: 'ambulance',
    number: '102',
    name: 'Ambulance',
    description:
      'Urgent medical transport and emergency ambulance support for injuries or health crises.',
    iconKey: 'ambulance',
    featured: false,
  },
];
