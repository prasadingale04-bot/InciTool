export const CASE_STATUSES = [
  'submitted',
  'under_review',
  'assigned',
  'investigation_in_progress',
  'awaiting_information',
  'resolved',
  'closed',
  'archived',
];

export const STATUS_META = {
  submitted: { label: 'Submitted', color: 'default' },
  under_review: { label: 'Under Review', color: 'info' },
  assigned: { label: 'Assigned', color: 'info' },
  investigation_in_progress: { label: 'Investigation In Progress', color: 'warning' },
  awaiting_information: { label: 'Awaiting Information', color: 'secondary' },
  resolved: { label: 'Resolved', color: 'success' },
  closed: { label: 'Closed', color: 'default' },
  archived: { label: 'Archived', color: 'default' },
};

export const PRIORITY_META = {
  low: { label: 'Low', color: 'success' },
  medium: { label: 'Medium', color: 'info' },
  high: { label: 'High', color: 'warning' },
  critical: { label: 'Critical', color: 'error' },
};

export const statusLabel = (status) =>
  (STATUS_META[status]?.label ||
    status
      ?.split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ')) || '—';

export const statusColor = (status) => STATUS_META[status]?.color || 'default';

export const priorityMeta = (p) => PRIORITY_META[p] || { label: p, color: 'default' };

export const isTerminalStatus = (status) => ['resolved', 'closed', 'archived'].includes(status);
