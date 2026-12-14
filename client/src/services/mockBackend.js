// In-memory mock backend for InciTool (frontend-only demo).
// Simulates a REST API with realistic latency, role-based scoping,
// RBAC enforcement, and an audit trail. No real server or database.

const delay = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms + Math.random() * 350));

const now = Date.now();
const daysAgo = (n, h = 10) => new Date(now - n * 86400000 - h * 3600000).toISOString();

// ---------------------------------------------------------------------------
// Seed users — three roles
// ---------------------------------------------------------------------------
export const seedUsers = [
  {
    id: 'u-reporter-1',
    name: 'Aarav Sharma',
    email: 'reporter@incitool.demo',
    password: 'password123',
    role: 'reporter',
    status: 'active',
    employeeId: 'EMP-1001',
    department: 'Engineering',
    twoFactorEnabled: false,
    createdAt: daysAgo(120),
  },
  {
    id: 'u-counsellor-1',
    name: 'Priya Nair',
    email: 'counsellor@incitool.demo',
    password: 'password123',
    role: 'counsellor',
    status: 'active',
    twoFactorEnabled: false,
    createdAt: daysAgo(200),
  },
  {
    id: 'u-coordinator-1',
    name: 'Prasad Ingale',
    email: 'prasadingales11@gmail.com',
    password: 'Saad@123',
    role: 'coordinator',
    status: 'active',
    twoFactorEnabled: false,
    createdAt: daysAgo(300),
  },
];

// ---------------------------------------------------------------------------
// Seed cases (incident reports promoted through the case lifecycle)
// ---------------------------------------------------------------------------
let caseSeq = 1042;

const mkCase = (overrides) => ({
  _id: `case-${caseSeq++}`,
  reportNumber: `INC-2026-${String(caseSeq - 1).padStart(4, '0')}`,
  title: '',
  description: '',
  category: 'other',
  incidentDate: daysAgo(10),
  location: '',
  personsInvolved: '',
  department: 'Operations',
  anonymous: false,
  anonymousTrackingId: null,
  reporterId: 'u-reporter-1',
  reporterName: 'Aarav Sharma',
  reporterEmployeeId: null,
  reporterDepartment: null,
  status: 'submitted',
  priority: 'medium',
  severity: 'medium',
  assignedCounsellorId: null,
  assignedCounsellorName: null,
  messages: [],
  notes: [],
  timeline: [],
  attachments: [],
  reports: [],
  createdAt: daysAgo(5),
  updatedAt: daysAgo(5),
  ...overrides,
});

const seedCases = [
  mkCase({
    title: 'Repeated unwelcome comments in team meetings',
    description:
      'Over the past three weeks I have been subjected to repeated comments about my background during team meetings. The remarks were made by a senior colleague in front of others and have continued despite my attempts to raise the matter informally.',
    category: 'harassment',
    incidentDate: daysAgo(21),
    location: 'Block C, Meeting Room 4',
    personsInvolved: 'One senior colleague (name withheld)',
    anonymous: true,
    anonymousTrackingId: 'AT-7F3K-92QD',
    reporterId: null,
    reporterName: 'Anonymous Reporter',
    status: 'investigation_in_progress',
    priority: 'high',
    assignedCounsellorId: 'u-counsellor-1',
    assignedCounsellorName: 'Priya Nair',
    timeline: [
      { at: daysAgo(6), event: 'Report submitted anonymously', actor: 'System' },
      { at: daysAgo(5), event: 'Report reviewed by counsellor', actor: 'Priya Nair' },
      { at: daysAgo(4), event: 'Activated as case and assigned to Priya Nair', actor: 'Rahul Verma' },
      { at: daysAgo(2), event: 'Status changed to Investigation In Progress', actor: 'Priya Nair' },
    ],
    messages: [
      {
        id: 'm-1',
        senderId: 'u-counsellor-1',
        senderName: 'Priya Nair (Confidential Counsellor)',
        isCounsellor: true,
        content:
          'Thank you for coming forward. I have reviewed your report and opened a confidential case. I will reach out through this channel only. Can you share approximate dates of the incidents?',
        at: daysAgo(5),
      },
      {
        id: 'm-2',
        senderId: 'anonymous',
        senderName: 'Anonymous Reporter',
        isCounsellor: false,
        content:
          'The incidents happened roughly on the 12th, 19th and 26th of last month, all during the Tuesday review meetings.',
        at: daysAgo(4),
      },
    ],
    notes: [
      {
        id: 'n-1',
        authorId: 'u-counsellor-1',
        authorName: 'Priya Nair',
        content: 'Initial assessment: pattern of behaviour suggests possible harassment. Recommend speaking with two meeting attendees. Keep reporter identity protected — do not disclose assignment details.',
        at: daysAgo(3),
      },
    ],
    createdAt: daysAgo(6),
    updatedAt: daysAgo(1),
  }),
  mkCase({
    title: 'Concern about biased allocation of project work',
    description:
      'I believe work allocations in my department are consistently skewed and several qualified colleagues are being sidelined. I am worried this reflects a broader pattern of favouritism.',
    category: 'discrimination',
    incidentDate: daysAgo(14),
    location: 'Remote / virtual',
    personsInvolved: 'Department head (not named)',
    anonymous: false,
    reporterId: 'u-reporter-1',
    reporterName: 'Aarav Sharma',
    status: 'awaiting_information',
    priority: 'medium',
    assignedCounsellorId: 'u-counsellor-1',
    assignedCounsellorName: 'Priya Nair',
    timeline: [
      { at: daysAgo(7), event: 'Report submitted', actor: 'Aarav Sharma' },
      { at: daysAgo(6), event: 'Assigned to Priya Nair', actor: 'Rahul Verma' },
      { at: daysAgo(2), event: 'Counsellor requested additional information', actor: 'Priya Nair' },
    ],
    messages: [
      {
        id: 'm-3',
        senderId: 'u-counsellor-1',
        senderName: 'Priya Nair (Confidential Counsellor)',
        isCounsellor: true,
        content:
          'Thank you for your report. To investigate fairly, could you share a few examples of allocation decisions and the timeframe you are referring to?',
        at: daysAgo(2),
      },
    ],
    createdAt: daysAgo(7),
    updatedAt: daysAgo(2),
  }),
  mkCase({
    title: 'Altercation near the north gate parking area',
    description:
      'A physical altercation was observed between two contractors in the north gate parking area around 6:40 PM. Security was notified. I am reporting this as a witness.',
    category: 'violence',
    incidentDate: daysAgo(9),
    location: 'North Gate Parking, Level B2',
    personsInvolved: 'Two contractors (unidentified)',
    anonymous: true,
    anonymousTrackingId: 'AT-2M8X-K4RT',
    reporterId: null,
    reporterName: 'Anonymous Reporter',
    status: 'under_review',
    priority: 'critical',
    assignedCounsellorId: null,
    assignedCounsellorName: null,
    timeline: [
      { at: daysAgo(4), event: 'Report submitted anonymously', actor: 'System' },
      { at: daysAgo(3), event: 'Flagged as high severity — awaiting counsellor review', actor: 'System' },
    ],
    createdAt: daysAgo(4),
    updatedAt: daysAgo(3),
  }),
  mkCase({
    title: 'Missing equipment from shared workstation',
    description:
      'A laptop and accessories were removed from my assigned workstation overnight. CCTV coverage in that area appears limited. I have already informed facilities.',
    category: 'theft',
    incidentDate: daysAgo(11),
    location: 'Floor 3, Hot-desking Zone B',
    personsInvolved: 'Unknown',
    anonymous: false,
    reporterId: 'u-reporter-1',
    reporterName: 'Aarav Sharma',
    status: 'resolved',
    priority: 'low',
    assignedCounsellorId: 'u-counsellor-1',
    assignedCounsellorName: 'Priya Nair',
    timeline: [
      { at: daysAgo(8), event: 'Report submitted', actor: 'Aarav Sharma' },
      { at: daysAgo(7), event: 'Case activated and assigned', actor: 'Rahul Verma' },
      { at: daysAgo(5), event: 'Investigation completed — item located in lost & found', actor: 'Priya Nair' },
      { at: daysAgo(4), event: 'Case resolved', actor: 'Priya Nair' },
    ],
    createdAt: daysAgo(8),
    updatedAt: daysAgo(4),
  }),
  mkCase({
    title: 'Unprofessional conduct during client call',
    description:
      'A team member used dismissive and unprofessional language towards a client during a recorded call. The recording is available upon request.',
    category: 'misconduct',
    incidentDate: daysAgo(5),
    location: 'Client call, recorded',
    personsInvolved: 'One team member',
    anonymous: true,
    anonymousTrackingId: 'AT-9P2D-W7HN',
    reporterId: null,
    reporterName: 'Anonymous Reporter',
    status: 'submitted',
    priority: 'medium',
    timeline: [{ at: daysAgo(2), event: 'Report submitted anonymously', actor: 'System' }],
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
  }),
  mkCase({
    title: 'Data shared outside approved channels',
    description:
      'Confidential project data appears to have been shared via an unapproved messaging channel. I am not certain who was involved and wish to report this responsibly.',
    category: 'misconduct',
    incidentDate: daysAgo(3),
    location: 'Virtual',
    personsInvolved: 'Unknown',
    anonymous: true,
    anonymousTrackingId: 'AT-4Q6L-Z8VB',
    reporterId: null,
    reporterName: 'Anonymous Reporter',
    status: 'closed',
    priority: 'high',
    assignedCounsellorId: 'u-counsellor-1',
    assignedCounsellorName: 'Priya Nair',
    timeline: [
      { at: daysAgo(12), event: 'Report submitted anonymously', actor: 'System' },
      { at: daysAgo(10), event: 'Case activated', actor: 'Rahul Verma' },
      { at: daysAgo(6), event: 'Investigation completed', actor: 'Priya Nair' },
      { at: daysAgo(3), event: 'Case closed', actor: 'Rahul Verma' },
    ],
    createdAt: daysAgo(12),
    updatedAt: daysAgo(3),
  }),
];

// ---------------------------------------------------------------------------
// Store — persisted to localStorage so sessions, tokens and data survive
// page reloads (behaves like a real database between refreshes).
// Bump STORE_KEY when the seed schema changes to force a reseed.
// ---------------------------------------------------------------------------
const STORE_KEY = 'incitool-mock-store-v2';

const initialStore = {
  users: [...seedUsers],
  cases: seedCases.map((c) => ({ ...c, messages: [...c.messages], notes: [...c.notes], timeline: [...c.timeline] })),
  auditLog: [
    { id: 'a-1', at: daysAgo(6), actor: 'System', action: 'Anonymous report INC-2026-1042 received' },
    { id: 'a-2', at: daysAgo(5), actor: 'Rahul Verma', action: 'Case INC-2026-1042 activated and assigned to Priya Nair' },
    { id: 'a-3', at: daysAgo(3), actor: 'Priya Nair', action: 'Case INC-2026-1047 closed with resolution notes' },
    { id: 'a-4', at: daysAgo(1), actor: 'Priya Nair', action: 'Case INC-2026-1042 moved to Investigation In Progress' },
  ],
  notifications: [
    { id: 'nt-1', userId: 'u-counsellor-1', type: 'case_assigned', title: 'New case assigned', body: 'INC-2026-1042 was assigned to you for investigation.', caseId: 'case-1042', read: false, at: daysAgo(4) },
    { id: 'nt-2', userId: 'u-counsellor-1', type: 'new_message', title: 'New reporter message', body: 'A reporter replied on INC-2026-1043.', caseId: 'case-1043', read: false, at: daysAgo(2) },
    { id: 'nt-3', userId: 'u-coordinator-1', type: 'case_status', title: 'Case status changed', body: 'INC-2026-1042 moved to Investigation In Progress.', caseId: 'case-1042', read: false, at: daysAgo(1) },
    { id: 'nt-4', userId: 'u-reporter-1', type: 'case_status', title: 'Case update', body: 'INC-2026-1043 is awaiting additional information from you.', caseId: 'case-1043', read: true, at: daysAgo(2) },
    { id: 'nt-5', userId: 'u-coordinator-1', type: 'report_submitted', title: 'New anonymous report', body: 'INC-2026-1046 was submitted anonymously and awaits triage.', caseId: 'case-1046', read: false, at: daysAgo(2) },
  ],
  tokens: {},
};

const loadStore = () => {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.cases)) return null;
    return parsed;
  } catch {
    return null;
  }
};

const persistStore = () => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Storage full or unavailable — mock continues in-memory only
  }
};

let store = loadStore() || initialStore;

const findUserByEmail = (email) => store.users.find((u) => u.email === email.toLowerCase());
const findUserById = (id) => store.users.find((u) => u.id === id);
const findCase = (id) => store.cases.find((c) => c._id === id || c.reportNumber === id);
const findReport = (c, reportId) => (c?.reports || []).find((r) => r._id === reportId);

// Counsellors may only touch cases assigned to them; coordinators see all.
const canAccessCase = (user, c) => {
  if (!c) return false;
  if (user.role === 'coordinator') return true;
  if (user.role === 'counsellor') return c.assignedCounsellorId === user.id;
  return false;
};

const emptyReportData = (c) => {
  const reporterUser = c.reporterId ? findUserById(c.reporterId) : null;
  return {
    caseInfo: {
      caseId: c._id,
      reportId: c.reportNumber,
      title: c.title,
      category: c.category,
      incidentDate: c.incidentDate,
      submittedAt: c.createdAt,
      department: c.department || '—',
      priority: c.priority,
      status: c.status,
    },
    reporter: {
      type: c.anonymous ? 'anonymous' : 'identified',
      name: c.anonymous ? null : c.reporterName,
      employeeId: c.anonymous ? null : c.reporterEmployeeId || reporterUser?.employeeId || '—',
      department: c.anonymous ? null : c.reporterDepartment || reporterUser?.department || '—',
      contact: c.anonymous ? null : reporterUser?.email || null,
    },
    incident: {
      description: c.description,
      location: c.location,
      personsInvolved: c.personsInvolved,
      witnesses: '',
      attachments: c.attachments || [],
    },
    investigation: {
      counsellorName: c.assignedCounsellorName || '',
      startDate: '',
      completionDate: '',
      methodology: '',
      peopleInterviewed: '',
      activities: '',
      evidenceReviewed: '',
    },
    evidence: {
      description: '',
      type: '',
      reference: '',
      witnessStatements: '',
      observations: '',
      keyFindings: '',
    },
    outcome: {
      result: '',
      detailedFindings: '',
      reason: '',
      supportingEvidence: '',
      observations: '',
    },
    recommendations: {
      actions: '',
      corrective: '',
      preventive: '',
      responsible: '',
      completionDate: '',
      followUp: '',
    },
    closure: {
      summary: '',
      closureDate: '',
      closedBy: '',
      managementReview: 'Pending',
      remarks: '',
    },
    declaration: {
      counsellorName: '',
      counsellorId: '',
      statement:
        'I hereby declare that the information contained in this report is true and correct to the best of my knowledge, and that this investigation was conducted in accordance with organizational policy and applicable confidentiality requirements.',
      signature: '',
      submittedAt: '',
    },
  };
};

let reportSeq = 1;
const mkReport = (c, user, baseData = null) => {
  const version = (c.reports || []).reduce((m, r) => Math.max(m, r.version || 0), 0) + 1;
  return {
    _id: `rpt-${Date.now()}-${reportSeq++}`,
    caseId: c._id,
    version,
    status: 'draft', // draft | finalized
    data: baseData || emptyReportData(c),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    submittedAt: null,
    submittedBy: null,
    createdBy: user.id,
  };
};

const pushAudit = (actor, action, caseId = null, actorRole = null) => {
  store.auditLog.unshift({
    id: `a-${Date.now()}`,
    at: new Date().toISOString(),
    actor,
    action,
    caseId,
    actorRole,
  });
};

let notifSeq = 100;
const notify = (userId, type, title, body, caseId = null) => {
  if (!userId) return;
  store.notifications.unshift({
    id: `nt-${notifSeq++}`,
    userId,
    type,
    title,
    body,
    caseId,
    read: false,
    at: new Date().toISOString(),
  });
};

const notifyCaseStakeholders = (c, type, title, body, excludeUserId = null) => {
  if (c.assignedCounsellorId && c.assignedCounsellorId !== excludeUserId) {
    notify(c.assignedCounsellorId, type, title, body, c._id);
  }
  store.users
    .filter((u) => u.role === 'coordinator' && u.id !== excludeUserId)
    .forEach((u) => notify(u.id, type, title, body, c._id));
  if (c.reporterId && c.reporterId !== excludeUserId) {
    notify(c.reporterId, type, title, body, c._id);
  }
};

const CASE_STATUSES = [
  'submitted',
  'under_review',
  'assigned',
  'investigation_in_progress',
  'awaiting_information',
  'resolved',
  'closed',
  'archived',
];

const ROLE_LABEL = {
  reporter: 'Reporter',
  counsellor: 'Confidential Counsellor',
  coordinator: 'Counselling Administrator',
};

const statusLabelSafe = (s) =>
  String(s || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------
const routes = [
  // ---- Auth ----
  {
    method: 'post',
    pattern: /^\/api\/auth\/login$/,
    handler: async ({ body }) => {
      const user = findUserByEmail(body.email || '');
      if (!user || user.password !== body.password) {
        throw { response: { status: 401, data: { message: 'Invalid email or password' } } };
      }
      if (user.status === 'inactive') {
        throw { response: { status: 403, data: { message: 'This account has been deactivated. Contact your Counselling Administrator.' } } };
      }
      const pending = { userId: user.id, code: user.twoFactorEnabled ? user.twoFactorCode : null };
      store.tokens[`pending-${user.id}`] = pending;
      pushAudit(user.name, 'Logged in', null, user.role);
      const token = `mock-jwt-${user.id}-${Date.now()}`;
      store.tokens[token] = user.id;
      const { password, twoFactorCode, ...safe } = user;
      return { data: { data: { requiresTwoFactor: false, token, user: safe } } };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/auth\/2fa\/verify-login$/,
    handler: async ({ body }) => {
      const user = findUserById(body.userId);
      if (!user || body.token !== user.twoFactorCode) {
        throw { response: { status: 401, data: { message: 'Invalid verification code' } } };
      }
      const token = `mock-jwt-${user.id}-${Date.now()}`;
      store.tokens[token] = user.id;
      pushAudit(user.name, 'Completed two-factor verification and logged in', null, user.role);
      const { password, twoFactorCode, ...safe } = user;
      return { data: { data: { token, user: safe } } };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/auth\/register$/,
    handler: async ({ body }) => {
      if (findUserByEmail(body.email || '')) {
        throw { response: { status: 409, data: { message: 'An account with this email already exists' } } };
      }
      const user = {
        id: `u-${Date.now()}`,
        name: body.name,
        email: body.email.toLowerCase(),
        password: body.password,
        role: 'reporter', // self-registration always creates a Reporter
        status: 'active',
        twoFactorEnabled: false,
        createdAt: new Date().toISOString(),
      };
      store.users.push(user);
      pushAudit(user.name, 'Registered a new reporter account');
      const { password, ...safe } = user;
      return { data: { data: { user: safe, message: 'Registration successful. Please verify your email.' } } };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/auth\/forgot-password$/,
    handler: async () => ({
      data: { data: { message: 'If the email exists, a password reset link has been sent.' } },
    }),
  },
  {
    method: 'post',
    pattern: /^\/api\/auth\/reset-password$/,
    handler: async () => ({
      data: { data: { message: 'Password reset successful' } },
    }),
  },
  {
    method: 'get',
    pattern: /^\/api\/auth\/verify-email$/,
    handler: async () => ({ data: { data: { verified: true } } }),
  },
  {
    method: 'get',
    pattern: /^\/api\/auth\/profile$/,
    handler: async ({ user }) => {
      const { password, twoFactorCode, ...safe } = user;
      return { data: { data: { user: safe } } };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/auth\/logout$/,
    handler: async () => ({ data: { data: { message: 'Logged out' } } }),
  },

  // ---- Reporter dashboard ----
  {
    method: 'get',
    pattern: /^\/api\/dashboard\/reporter$/,
    handler: async ({ user }) => {
      const mine = store.cases.filter(
        (c) => c.reporterId === user.id || (c.anonymous && c.reporterId === user.id)
      );
      const active = mine.filter((c) => !['resolved', 'closed', 'archived'].includes(c.status));
      const unreadMessages = mine.reduce(
        (acc, c) => acc + c.messages.filter((m) => m.isCounsellor).length,
        0
      );
      return {
        data: {
          data: {
            summary: {
              totalReports: mine.length,
              activeCases: active.length,
              unreadMessages,
              unreadNotifications: active.length,
            },
            recentReports: mine.slice(0, 5),
          },
        },
      };
    },
  },

  // ---- Reports ----
  {
    method: 'get',
    pattern: /^\/api\/reports$/,
    handler: async ({ user }) => {
      if (user.role !== 'reporter') {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const mine = store.cases.filter((c) => c.reporterId === user.id);
      return { data: { data: { reports: mine, total: mine.length } } };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/reports$/,
    handler: async ({ body, user }) => {
      const anonymous = !!body.anonymous;
      const attachments = Array.isArray(body.attachments) ? body.attachments : [];
      const severity = body.severity || (body.category === 'violence' ? 'critical' : 'medium');
      const c = mkCase({
        title: body.title,
        description: body.description,
        category: body.category,
        incidentDate: body.incidentDate,
        location: body.location || '',
        personsInvolved: body.personsInvolved || '',
        department: body.department || 'Operations',
        severity,
        attachments,
        anonymous,
        anonymousTrackingId: anonymous ? `AT-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}` : null,
        reporterId: anonymous || !user ? null : user.id,
        reporterName: anonymous || !user ? 'Anonymous Reporter' : user.name,
        reporterEmployeeId: anonymous || !user ? null : body.employeeId || user.employeeId || null,
        reporterDepartment: anonymous || !user ? null : body.department || user.department || null,
        priority: severity === 'critical' ? 'critical' : severity === 'high' ? 'high' : 'medium',
        status: 'submitted',
        timeline: [
          {
            at: new Date().toISOString(),
            event: anonymous ? 'Report submitted anonymously' : 'Report submitted',
            actor: anonymous || !user ? 'System' : user.name,
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      store.cases.unshift(c);
      const actorName = anonymous || !user ? 'Anonymous Reporter' : user.name;
      pushAudit(actorName, `Submitted report ${c.reportNumber}${anonymous || !user ? ' (anonymous)' : ''}`, c._id, anonymous || !user ? 'anonymous' : user.role);
      store.users
        .filter((u) => ['counsellor', 'coordinator'].includes(u.role))
        .forEach((u) =>
          notify(u.id, 'report_submitted', 'New incident report', `${c.reportNumber}: ${c.title}`, c._id)
        );
      return { data: { data: { report: c, message: 'Report submitted successfully' } } };
    },
  },
  {
    method: 'get',
    pattern: /^\/api\/reports\/([^/]+)$/,
    handler: async ({ params, user }) => {
      if (user.role !== 'reporter') {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const c = findCase(params[0]);
      if (!c || c.reporterId !== user.id) {
        throw { response: { status: 404, data: { message: 'Report not found' } } };
      }
      return { data: { data: { report: c } } };
    },
  },

  // ---- Counsellor dashboard ----
  {
    method: 'get',
    pattern: /^\/api\/dashboard\/counsellor$/,
    handler: async ({ user }) => {
      const mine = store.cases.filter((c) => c.assignedCounsellorId === user.id);
      const pending = mine.filter((c) => ['submitted', 'under_review', 'awaiting_information'].includes(c.status));
      const unread = mine.reduce((acc, c) => acc + c.messages.filter((m) => !m.isCounsellor).length, 0);
      return {
        data: {
          data: {
            summary: {
              assignedCases: mine.length,
              pendingReview: pending.length,
              unreadMessages: unread,
              resolvedThisMonth: mine.filter((c) => c.status === 'resolved' || c.status === 'closed').length,
            },
            recentCases: mine.slice(0, 5),
          },
        },
      };
    },
  },

  // ---- Cases (counsellor + coordinator) ----
  {
    method: 'get',
    pattern: /^\/api\/cases$/,
    handler: async ({ user }) => {
      if (!['counsellor', 'coordinator'].includes(user.role)) {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const list =
        user.role === 'coordinator'
          ? store.cases
          : store.cases.filter((c) => c.assignedCounsellorId === user.id || c.status === 'submitted' || c.status === 'under_review');
      return { data: { data: { cases: list, total: list.length } } };
    },
  },
  {
    method: 'get',
    pattern: /^\/api\/cases\/([^/]+)$/,
    handler: async ({ params, user }) => {
      if (!['counsellor', 'coordinator'].includes(user.role)) {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const c = findCase(params[0]);
      if (!c) throw { response: { status: 404, data: { message: 'Case not found' } } };
      return { data: { data: { case: c } } };
    },
  },
  {
    method: 'patch',
    pattern: /^\/api\/cases\/([^/]+)$/,
    handler: async ({ params, body, user }) => {
      const c = findCase(params[0]);
      if (!c) throw { response: { status: 404, data: { message: 'Case not found' } } };
      if (body.status) {
        if (!CASE_STATUSES.includes(body.status)) {
          throw { response: { status: 400, data: { message: 'Invalid status' } } };
        }
        c.status = body.status;
        c.timeline.push({ at: new Date().toISOString(), event: `Status changed to ${body.status.replace(/_/g, ' ')}`, actor: user.name });
        pushAudit(user.name, `Changed status of ${c.reportNumber} to ${body.status}`, c._id, user.role);
        notifyCaseStakeholders(
          c,
          'case_status',
          `Case ${c.reportNumber} updated`,
          `Status changed to ${statusLabelSafe(body.status)}.`,
          user.id
        );
      }
      if (body.priority) {
        c.priority = body.priority;
        pushAudit(user.name, `Changed priority of ${c.reportNumber} to ${body.priority}`, c._id, user.role);
      }
      if (body.note) {
        c.notes.push({ id: `n-${Date.now()}`, authorId: user.id, authorName: user.name, content: body.note, at: new Date().toISOString() });
        pushAudit(user.name, `Added investigation note to ${c.reportNumber}`, c._id, user.role);
      }
      c.updatedAt = new Date().toISOString();
      return { data: { data: { case: c, message: 'Case updated' } } };
    },
  },
  {
    method: 'delete',
    pattern: /^\/api\/cases\/([^/]+)$/,
    handler: async ({ params, user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Only the Counselling Administrator may delete cases' } } };
      }
      const c = findCase(params[0]);
      if (!c) throw { response: { status: 404, data: { message: 'Case not found' } } };
      store.cases = store.cases.filter((x) => x._id !== c._id);
      store.notifications = store.notifications.filter((n) => n.caseId !== c._id);
      pushAudit(user.name, `Deleted case ${c.reportNumber} (${c.title})`, c._id, user.role);
      return { data: { data: { message: 'Case deleted' } } };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/cases\/([^/]+)\/messages$/,
    handler: async ({ params, body, user }) => {
      const c = findCase(params[0]);
      if (!c) throw { response: { status: 404, data: { message: 'Case not found' } } };
      const isCounsellorRole = ['counsellor', 'coordinator'].includes(user.role);
      const isOwningReporter = user.role === 'reporter' && c.reporterId === user.id;
      if (!isCounsellorRole && !isOwningReporter) {
        throw { response: { status: 403, data: { message: 'You may only message cases you are party to' } } };
      }
      const msg = {
        id: `m-${Date.now()}`,
        senderId: user.id,
        senderName: isCounsellorRole ? `${user.name} (${ROLE_LABEL[user.role]})` : user.name,
        isCounsellor: isCounsellorRole,
        content: body.content,
        at: new Date().toISOString(),
      };
      c.messages.push(msg);
      pushAudit(user.name, `Posted a message on ${c.reportNumber}`, c._id, user.role);
      if (isCounsellorRole && c.reporterId) {
        notify(c.reporterId, 'new_message', 'New message from your counsellor', `${c.reportNumber}: you have a new confidential message.`, c._id);
      } else if (isOwningReporter) {
        notifyCaseStakeholders(c, 'new_message', 'New reporter message', `${c.reportNumber}: the reporter sent a new message.`, user.id);
      }
      return { data: { data: { message: msg } } };
    },
  },

  // ---- Coordinator ----
  {
    method: 'get',
    pattern: /^\/api\/dashboard\/coordinator$/,
    handler: async () => {
      const counsellors = store.users.filter((u) => u.role === 'counsellor');
      const active = store.cases.filter((c) => !['resolved', 'closed', 'archived'].includes(c.status));
      return {
        data: {
          data: {
            summary: {
              totalReports: store.cases.length,
              activeCases: active.length,
              closedCases: store.cases.filter((c) => ['resolved', 'closed', 'archived'].includes(c.status)).length,
              counsellors: counsellors.length,
              anonymousReports: store.cases.filter((c) => c.anonymous).length,
              highPriority: store.cases.filter((c) => c.priority === 'high' || c.priority === 'critical').length,
            },
            counsellorWorkload: counsellors.map((csl) => ({
              id: csl.id,
              name: csl.name,
              activeCases: store.cases.filter((c) => c.assignedCounsellorId === csl.id && !['resolved', 'closed', 'archived'].includes(c.status)).length,
            })),
            byStatus: CASE_STATUSES.map((st) => ({
              status: st,
              count: store.cases.filter((c) => c.status === st).length,
            })).filter((d) => d.count > 0),
            recentAudit: store.auditLog.slice(0, 6),
          },
        },
      };
    },
  },
  {
    method: 'patch',
    pattern: /^\/api\/cases\/([^/]+)\/assign$/,
    handler: async ({ params, body, user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Only the Counselling Administrator may assign cases' } } };
      }
      const c = findCase(params[0]);
      if (!c) throw { response: { status: 404, data: { message: 'Case not found' } } };
      const counsellor = findUserById(body.counsellorId);
      if (!counsellor || counsellor.role !== 'counsellor') {
        throw { response: { status: 400, data: { message: 'Invalid counsellor' } } };
      }
      c.assignedCounsellorId = counsellor.id;
      c.assignedCounsellorName = counsellor.name;
      if (!['investigation_in_progress', 'resolved', 'closed'].includes(c.status)) c.status = 'assigned';
      c.timeline.push({ at: new Date().toISOString(), event: `Assigned to ${counsellor.name}`, actor: user.name });
      c.updatedAt = new Date().toISOString();
      pushAudit(user.name, `Assigned ${c.reportNumber} to ${counsellor.name}`, c._id, user.role);
      notify(
        counsellor.id,
        'case_assigned',
        'Case assigned to you',
        `${c.reportNumber}: ${c.title} has been assigned to you for investigation.`,
        c._id
      );
      return { data: { data: { case: c, message: 'Case assigned' } } };
    },
  },
  {
    method: 'get',
    pattern: /^\/api\/coordinator\/analytics$/,
    handler: async () => {
      const byStatus = {};
      const byCategory = {};
      const byPriority = {};
      CASE_STATUSES.forEach((s) => (byStatus[s] = 0));
      store.cases.forEach((c) => {
        byStatus[c.status] = (byStatus[c.status] || 0) + 1;
        byCategory[c.category] = (byCategory[c.category] || 0) + 1;
        byPriority[c.priority] = (byPriority[c.priority] || 0) + 1;
      });
      const counsellors = store.users.filter((u) => u.role === 'counsellor');
      return {
        data: {
          data: {
            byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
            byCategory: Object.entries(byCategory).map(([category, count]) => ({ category, count })),
            byPriority: Object.entries(byPriority).map(([priority, count]) => ({ priority, count })),
            counsellorWorkload: counsellors.map((csl) => ({
              name: csl.name,
              cases: store.cases.filter((c) => c.assignedCounsellorId === csl.id).length,
            })),
            monthlyTrend: [
              { month: 'Aug', reports: 3 }, { month: 'Sep', reports: 5 }, { month: 'Oct', reports: 4 },
              { month: 'Nov', reports: 7 }, { month: 'Dec', reports: store.cases.length },
            ],
          },
        },
      };
    },
  },
  {
    method: 'get',
    pattern: /^\/api\/coordinator\/counsellors$/,
    handler: async ({ user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const counsellors = store.users
        .filter((u) => u.role === 'counsellor')
        .map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          status: u.status || 'active',
          createdAt: u.createdAt,
          activeCases: store.cases.filter(
            (c) => c.assignedCounsellorId === u.id && !['resolved', 'closed', 'archived'].includes(c.status)
          ).length,
          totalCases: store.cases.filter((c) => c.assignedCounsellorId === u.id).length,
        }));
      return { data: { data: { counsellors } } };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/coordinator\/counsellors$/,
    handler: async ({ body, user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Only the Counselling Administrator may onboard counsellors' } } };
      }
      if (!body.name || !body.email || !body.password) {
        throw { response: { status: 400, data: { message: 'Name, email and temporary password are required' } } };
      }
      if (findUserByEmail(body.email)) {
        throw { response: { status: 409, data: { message: 'A user with this email already exists' } } };
      }
      if (String(body.password).length < 8) {
        throw { response: { status: 400, data: { message: 'Temporary password must be at least 8 characters' } } };
      }
      const counsellor = {
        id: `u-csl-${Date.now()}`,
        name: body.name.trim(),
        email: body.email.toLowerCase().trim(),
        password: body.password,
        role: 'counsellor',
        status: 'active',
        twoFactorEnabled: false,
        createdAt: new Date().toISOString(),
      };
      store.users.push(counsellor);
      pushAudit(user.name, `Onboarded new Confidential Counsellor ${counsellor.name} (${counsellor.email})`, null, user.role);
      const { password, ...safe } = counsellor;
      return { data: { data: { counsellor: safe, message: 'Counsellor onboarded successfully' } } };
    },
  },
  {
    method: 'patch',
    pattern: /^\/api\/coordinator\/counsellors\/([^/]+)$/,
    handler: async ({ params, body, user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const target = findUserById(params[0]);
      if (!target || target.role !== 'counsellor') {
        throw { response: { status: 404, data: { message: 'Counsellor not found' } } };
      }
      if (body.status && ['active', 'inactive'].includes(body.status)) {
        target.status = body.status;
        pushAudit(
          user.name,
          `${body.status === 'active' ? 'Activated' : 'Deactivated'} counsellor account ${target.name}`,
          null,
          user.role
        );
      }
      const { password, twoFactorCode, ...safe } = target;
      return { data: { data: { counsellor: safe, message: 'Counsellor updated' } } };
    },
  },
  {
    method: 'delete',
    pattern: /^\/api\/coordinator\/counsellors\/([^/]+)$/,
    handler: async ({ params, user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const target = findUserById(params[0]);
      if (!target || target.role !== 'counsellor') {
        throw { response: { status: 404, data: { message: 'Counsellor not found' } } };
      }
      if (target.id === user.id) {
        throw { response: { status: 400, data: { message: 'You cannot delete your own account' } } };
      }
      store.users = store.users.filter((u) => u.id !== target.id);
      // Unassign any cases held by the removed counsellor
      store.cases.forEach((c) => {
        if (c.assignedCounsellorId === target.id) {
          c.assignedCounsellorId = null;
          c.assignedCounsellorName = null;
          c.timeline.push({ at: new Date().toISOString(), event: `Unassigned — counsellor ${target.name} removed`, actor: user.name });
        }
      });
      store.notifications = store.notifications.filter((n) => n.userId !== target.id);
      pushAudit(user.name, `Deleted counsellor account ${target.name} (${target.email})`, null, user.role);
      return { data: { data: { message: 'Counsellor deleted' } } };
    },
  },

  // ---- Reporter management (coordinator only) ----
  {
    method: 'get',
    pattern: /^\/api\/coordinator\/reporters$/,
    handler: async ({ user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const reporters = store.users
        .filter((u) => u.role === 'reporter')
        .map((u) => {
          const reports = store.cases.filter((c) => c.reporterId === u.id);
          const lastReport = reports.length
            ? reports.reduce((a, b) => (new Date(a.createdAt) > new Date(b.createdAt) ? a : b))
            : null;
          return {
            id: u.id,
            name: u.name,
            email: u.email,
            status: u.status || 'active',
            createdAt: u.createdAt,
            totalReports: reports.length,
            activeReports: reports.filter((c) => !['resolved', 'closed', 'archived'].includes(c.status)).length,
            lastReportAt: lastReport?.createdAt || null,
          };
        });
      return { data: { data: { reporters } } };
    },
  },
  {
    method: 'get',
    pattern: /^\/api\/coordinator\/reporters\/([^/]+)\/reports$/,
    handler: async ({ params, user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const target = findUserById(params[0]);
      if (!target || target.role !== 'reporter') {
        throw { response: { status: 404, data: { message: 'Reporter not found' } } };
      }
      const reports = store.cases.filter((c) => c.reporterId === target.id);
      return { data: { data: { reports } } };
    },
  },
  {
    method: 'patch',
    pattern: /^\/api\/coordinator\/reporters\/([^/]+)$/,
    handler: async ({ params, body, user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const target = findUserById(params[0]);
      if (!target || target.role !== 'reporter') {
        throw { response: { status: 404, data: { message: 'Reporter not found' } } };
      }
      if (body.status && ['active', 'inactive'].includes(body.status)) {
        target.status = body.status;
        pushAudit(
          user.name,
          `${body.status === 'active' ? 'Activated' : 'Deactivated'} reporter account ${target.name}`,
          null,
          user.role
        );
      }
      const { password, twoFactorCode, ...safe } = target;
      return { data: { data: { reporter: safe, message: 'Reporter updated' } } };
    },
  },
  {
    method: 'delete',
    pattern: /^\/api\/coordinator\/reporters\/([^/]+)$/,
    handler: async ({ params, user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      const target = findUserById(params[0]);
      if (!target || target.role !== 'reporter') {
        throw { response: { status: 404, data: { message: 'Reporter not found' } } };
      }
      store.users = store.users.filter((u) => u.id !== target.id);
      store.notifications = store.notifications.filter((n) => n.userId !== target.id);
      pushAudit(user.name, `Deleted reporter account ${target.name} (${target.email})`, null, user.role);
      return { data: { data: { message: 'Reporter deleted' } } };
    },
  },
  {
    method: 'get',
    pattern: /^\/api\/coordinator\/audit-log$/,
    handler: async ({ user }) => {
      if (user.role !== 'coordinator') {
        throw { response: { status: 403, data: { message: 'Access denied' } } };
      }
      return { data: { data: { entries: store.auditLog } } };
    },
  },

  // ---- Case Reports (Confidential Case Report Generator) ----
  {
    method: 'get',
    pattern: /^\/api\/cases\/([^/]+)\/reports$/,
    handler: async ({ params, user }) => {
      const c = findCase(params[0]);
      if (!canAccessCase(user, c)) {
        throw { response: { status: c ? 403 : 404, data: { message: c ? 'You may only access reports for cases assigned to you' : 'Case not found' } } };
      }
      const reports = [...(c.reports || [])].sort((a, b) => b.version - a.version);
      return { data: { data: { reports } } };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/cases\/([^/]+)\/reports$/,
    handler: async ({ params, body, user }) => {
      const c = findCase(params[0]);
      if (!canAccessCase(user, c)) {
        throw { response: { status: c ? 403 : 404, data: { message: c ? 'You may only generate reports for cases assigned to you' : 'Case not found' } } };
      }
      // New revision copies the latest report's data so counsellors can amend a finalized report
      const latest = (c.reports || []).slice().sort((a, b) => b.version - a.version)[0];
      const report = mkReport(c, user, latest ? JSON.parse(JSON.stringify(latest.data)) : null);
      if (body?.data && typeof body.data === 'object') {
        report.data = { ...report.data, ...body.data };
      }
      c.reports = c.reports || [];
      c.reports.push(report);
      c.updatedAt = new Date().toISOString();
      pushAudit(user.name, `Created report draft v${report.version} for ${c.reportNumber}`, c._id, user.role);
      return { data: { data: { report } } };
    },
  },
  {
    method: 'get',
    pattern: /^\/api\/cases\/([^/]+)\/reports\/([^/]+)$/,
    handler: async ({ params, user }) => {
      const c = findCase(params[0]);
      const r = findReport(c, params[1]);
      if (!c || !r || !canAccessCase(user, c)) {
        throw { response: { status: 404, data: { message: 'Report not found' } } };
      }
      return { data: { data: { report: r, case: c } } };
    },
  },
  {
    method: 'put',
    pattern: /^\/api\/cases\/([^/]+)\/reports\/([^/]+)$/,
    handler: async ({ params, body, user }) => {
      const c = findCase(params[0]);
      const r = findReport(c, params[1]);
      if (!c || !r || !canAccessCase(user, c)) {
        throw { response: { status: 404, data: { message: 'Report not found' } } };
      }
      if (r.status === 'finalized') {
        throw { response: { status: 409, data: { message: 'Finalized reports are read-only. Create a new revision to amend.' } } };
      }
      if (body?.data && typeof body.data === 'object') {
        r.data = { ...r.data, ...body.data };
      }
      r.updatedAt = new Date().toISOString();
      pushAudit(user.name, `Updated report draft v${r.version} for ${c.reportNumber}`, c._id, user.role);
      return { data: { data: { report: r } } };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/cases\/([^/]+)\/reports\/([^/]+)\/submit$/,
    handler: async ({ params, user }) => {
      const c = findCase(params[0]);
      const r = findReport(c, params[1]);
      if (!c || !r || !canAccessCase(user, c)) {
        throw { response: { status: 404, data: { message: 'Report not found' } } };
      }
      if (r.status === 'finalized') {
        throw { response: { status: 409, data: { message: 'Report is already finalized' } } };
      }
      // Mandatory-field validation
      const missing = [];
      if (!r.data?.outcome?.result) missing.push('Investigation Outcome');
      if (!r.data?.outcome?.detailedFindings) missing.push('Detailed Findings');
      if (!r.data?.closure?.summary) missing.push('Final Resolution Summary');
      if (!r.data?.declaration?.signature) missing.push('Counsellor Declaration signature');
      if (missing.length) {
        throw { response: { status: 400, data: { message: `Missing required fields: ${missing.join(', ')}` } } };
      }
      r.status = 'finalized';
      r.submittedAt = new Date().toISOString();
      r.submittedBy = user.id;
      r.data.declaration.counsellorName = r.data.declaration.counsellorName || user.name;
      r.data.declaration.counsellorId = r.data.declaration.counsellorId || user.id;
      r.data.declaration.submittedAt = r.submittedAt;
      if (!r.data.closure.closureDate) r.data.closure.closureDate = r.submittedAt.slice(0, 10);
      if (!r.data.closure.closedBy) r.data.closure.closedBy = user.name;
      r.updatedAt = r.submittedAt;
      pushAudit(user.name, `Finalized case report v${r.version} for ${c.reportNumber}`, c._id, user.role);
      return { data: { data: { report: r, message: 'Report finalized successfully' } } };
    },
  },
  {
    method: 'get',
    pattern: /^\/api\/cases\/([^/]+)\/reports\/([^/]+)\/pdf$/,
    handler: async ({ params, user }) => {
      const c = findCase(params[0]);
      const r = findReport(c, params[1]);
      if (!c || !r || !canAccessCase(user, c)) {
        throw { response: { status: 404, data: { message: 'Report not found' } } };
      }
      return { data: { data: { report: r, case: c } } };
    },
  },

  // ---- Notifications ----
  {
    method: 'get',
    pattern: /^\/api\/notifications$/,
    handler: async ({ user }) => {
      const mine = store.notifications
        .filter((n) => n.userId === user.id)
        .sort((a, b) => new Date(b.at) - new Date(a.at));
      return {
        data: {
          data: {
            notifications: mine,
            unreadCount: mine.filter((n) => !n.read).length,
          },
        },
      };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/notifications\/([^/]+)\/read$/,
    handler: async ({ params, user }) => {
      const n = store.notifications.find((x) => x.id === params[0] && x.userId === user.id);
      if (n) n.read = true;
      return { data: { data: { ok: true } } };
    },
  },
  {
    method: 'post',
    pattern: /^\/api\/notifications\/read-all$/,
    handler: async ({ user }) => {
      store.notifications
        .filter((n) => n.userId === user.id)
        .forEach((n) => (n.read = true));
      return { data: { data: { ok: true } } };
    },
  },
];

// ---------------------------------------------------------------------------
// Public API used by services/api.js
// ---------------------------------------------------------------------------
export const mockRequest = async (method, url, body, headers = {}) => {
  await delay();

  const token = headers.Authorization?.replace('Bearer ', '');
  let user = null;
  if (token && store.tokens[token]) {
    user = findUserById(store.tokens[token]);
  }

  const route = routes.find((r) => r.method === method && r.pattern.test(url));
  if (!route) {
    throw { response: { status: 404, data: { message: `No mock route for ${method.toUpperCase()} ${url}` } } };
  }

  const params = url.match(route.pattern).slice(1);
  const isAuthRoute = url.startsWith('/api/auth/login') || url.startsWith('/api/auth/register') || url.startsWith('/api/auth/2fa') || url.startsWith('/api/auth/forgot') || url.startsWith('/api/auth/reset') || url.startsWith('/api/auth/verify');
  const isPublicAnonymousReport = method === 'post' && url === '/api/reports' && body?.anonymous === true;

  if (!user && !isAuthRoute && !isPublicAnonymousReport) {
    throw { response: { status: 401, data: { message: 'Authentication required' } } };
  }

  const result = await route.handler({ body: body || {}, params, user, headers });
  persistStore();
  return result;
};

export const __mockStore = store; // exposed for debugging in devtools
