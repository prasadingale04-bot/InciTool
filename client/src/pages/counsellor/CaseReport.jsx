import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  MenuItem,
  Chip,
  CircularProgress,
  Alert,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItemButton,
  ListItemText,
  Skeleton,
} from '@mui/material';
import {
  ArrowBack,
  Save,
  Send,
  Print,
  CheckCircle,
} from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { statusLabel, priorityMeta } from '../../utils/caseHelpers';

const NAV_ITEMS = [
  ['A', 'Case Information', 'caseInfo'],
  ['B', 'Reporter Information', 'reporter'],
  ['C', 'Incident Details', 'incident'],
  ['D', 'Investigation Details', 'investigation'],
  ['E', 'Evidence & Findings', 'evidence'],
  ['F', 'Investigation Outcome', 'outcome'],
  ['G', 'Recommendations', 'recommendations'],
  ['H', 'Case Closure', 'closure'],
  ['I', 'Counsellor Declaration', 'declaration'],
];

const OUTCOMES = [
  'Substantiated',
  'Partially Substantiated',
  'Unsubstantiated',
  'Inconclusive',
  'Outside Scope',
];

const Field = ({ label, value, onChange, multiline, rows = 3, disabled, type, helperText }) => (
  <TextField
    fullWidth
    size="small"
    label={label}
    value={value ?? ''}
    onChange={onChange ? (e) => onChange(e.target.value) : undefined}
    multiline={multiline}
    rows={multiline ? rows : undefined}
    disabled={disabled}
    type={type}
    helperText={helperText}
    InputLabelProps={type === 'date' ? { shrink: true } : undefined}
    sx={{ mb: 2 }}
  />
);

const ReadOnly = ({ label, value }) => (
  <Box sx={{ mb: 2 }}>
    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block' }}>
      {label}
    </Typography>
    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{value || '—'}</Typography>
  </Box>
);

const SectionCard = ({ letter, title, children, finalized }) => (
  <Paper id={`section-${letter}`} sx={{ p: 3, mb: 3, scrollMarginTop: 90 }}>
    <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5, color: '#0F2942', display: 'flex', alignItems: 'center', gap: 1 }}>
      <Chip label={letter} size="small" sx={{ bgcolor: '#1E6B7B', color: '#fff', fontWeight: 700 }} />
      {title}
      {finalized && <Chip label="Finalized — read only" size="small" color="success" variant="outlined" sx={{ ml: 'auto' }} />}
    </Typography>
    <Divider sx={{ mb: 2.5 }} />
    {children}
  </Paper>
);

const CaseReport = () => {
  const { id, reportId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [caseData, setCaseData] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const res = await api.get(`/api/cases/${id}/reports/${reportId}`);
      const { report: r, case: c } = res.data.data;
      setReport(r);
      setCaseData(c);
      setData(JSON.parse(JSON.stringify(r.data)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [id, reportId]);

  useEffect(() => { load(); }, [load]);

  const isFinalized = report?.status === 'finalized';
  const set = (section, field, value) =>
    setData((d) => ({ ...d, [section]: { ...d[section], [field]: value } }));

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const res = await api.put(`/api/cases/${id}/reports/${reportId}`, { data });
      setReport(res.data.data.report);
      toast.success('Draft saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  const missingRequired = () => {
    const missing = [];
    if (!data?.outcome?.result) missing.push('F. Investigation Outcome — Outcome');
    if (!data?.outcome?.detailedFindings) missing.push('F. Investigation Outcome — Detailed Findings');
    if (!data?.closure?.summary) missing.push('H. Case Closure — Final Resolution Summary');
    if (!data?.declaration?.signature?.trim()) missing.push('I. Counsellor Declaration — Digital Signature');
    return missing;
  };

  const handleSubmit = async () => {
    const missing = missingRequired();
    if (missing.length) {
      toast.error(`Please complete required fields: ${missing.join('; ')}`);
      setConfirmOpen(false);
      return;
    }
    setSubmitting(true);
    try {
      // Persist the latest edits before finalizing — the server validates
      // the stored report data, not the in-memory form state.
      await api.put(`/api/cases/${id}/reports/${reportId}`, { data });
      const res = await api.post(`/api/cases/${id}/reports/${reportId}/submit`);
      setReport(res.data.data.report);
      setConfirmOpen(false);
      toast.success('Case report finalized and submitted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  const scrollTo = (key) => {
    const el = document.getElementById(`section-${key}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={300} height={48} />
        <Skeleton variant="rectangular" height={500} sx={{ borderRadius: 2 }} />
      </Box>
    );
  }

  if (error || !report || !data) {
    return (
      <Box>
        <Alert severity="error" sx={{ mb: 2 }}>{error || 'Report not found'}</Alert>
        <Button startIcon={<ArrowBack />} onClick={() => navigate(`/dashboard/counsellor/cases/${id}`)}>
          Back to case
        </Button>
      </Box>
    );
  }

  const c = caseData;
  const d = data;
  const isAnonymous = d.reporter?.type === 'anonymous';

  return (
    <Box>
      <Button startIcon={<ArrowBack />} onClick={() => navigate(`/dashboard/counsellor/cases/${id}`)} sx={{ mb: 1 }}>
        Back to Case
      </Button>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 0.5 }}>
        <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942' }}>
          Confidential Case Report
        </Typography>
        <Chip
          label={`v${report.version} · ${report.status === 'finalized' ? 'Finalized' : 'Draft'}`}
          color={report.status === 'finalized' ? 'success' : 'warning'}
          sx={{ fontWeight: 700 }}
        />
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
        {c?.reportNumber} — {c?.title} · Assigned counsellor: {d.investigation?.counsellorName || '—'}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 3 }}>
        Drafts autosave only when you click Save Draft. Finalized reports are immutable — use “New Revision” from the case page to amend.
      </Typography>

      {isFinalized && (
        <Alert severity="success" icon={<CheckCircle />} sx={{ mb: 3 }}>
          This report was finalized on {report.submittedAt ? format(new Date(report.submittedAt), 'MMMM dd, yyyy HH:mm') : '—'}.
          It is read-only. Use the print view to generate a PDF copy.
        </Alert>
      )}

      <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
        {/* Section navigator */}
        <Paper sx={{ width: 230, flexShrink: 0, position: 'sticky', top: 90, p: 1, display: { xs: 'none', md: 'block' } }}>
          <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ px: 1.5, py: 1, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Report Sections
          </Typography>
          {NAV_ITEMS.map(([letter, title, key]) => (
            <ListItemButton key={letter} onClick={() => scrollTo(key)} sx={{ borderRadius: 1, py: 0.5 }}>
              <ListItemText
                primary={`${letter}. ${title}`}
                primaryTypographyProps={{ variant: 'body2', fontSize: '0.85rem' }}
              />
            </ListItemButton>
          ))}
        </Paper>

        {/* Sections */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {/* A. Case Information */}
          <SectionCard letter="A" title="Case Information" finalized={isFinalized}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '0 24px' }}>
              <ReadOnly label="Case ID" value={d.caseInfo?.caseId} />
              <ReadOnly label="Report ID" value={d.caseInfo?.reportId} />
              <ReadOnly label="Case Title" value={d.caseInfo?.title} />
              <ReadOnly label="Incident Category" value={d.caseInfo?.category} />
              <ReadOnly label="Incident Date" value={d.caseInfo?.incidentDate ? format(new Date(d.caseInfo.incidentDate), 'MMMM dd, yyyy') : '—'} />
              <ReadOnly label="Report Submission Date" value={d.caseInfo?.submittedAt ? format(new Date(d.caseInfo.submittedAt), 'MMMM dd, yyyy') : '—'} />
              <ReadOnly label="Department" value={d.caseInfo?.department} />
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block' }}>Case Priority</Typography>
                {c?.priority && <Chip label={priorityMeta(c.priority).label} size="small" color={priorityMeta(c.priority).color} sx={{ fontWeight: 700 }} />}
              </Box>
              <ReadOnly label="Current Case Status" value={d.caseInfo?.status ? statusLabel(d.caseInfo.status) : '—'} />
            </Box>
          </SectionCard>

          {/* B. Reporter Information */}
          <SectionCard letter="B" title="Reporter Information" finalized={isFinalized}>
            {isAnonymous ? (
              <Alert severity="info" sx={{ mb: 2 }}>
                Anonymous reporter — identity is protected and cannot be disclosed in this report.
              </Alert>
            ) : null}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '0 24px' }}>
              <ReadOnly label="Reporter Type" value={isAnonymous ? 'Anonymous' : 'Identified'} />
              <ReadOnly label="Reporter Name" value={isAnonymous ? 'Withheld (anonymous)' : d.reporter?.name} />
              <ReadOnly label="Employee ID" value={d.reporter?.employeeId} />
              <ReadOnly label="Department" value={d.reporter?.department} />
              <ReadOnly label="Contact Information" value={isAnonymous ? 'Withheld (anonymous)' : d.reporter?.contact} />
            </Box>
          </SectionCard>

          {/* C. Incident Details */}
          <SectionCard letter="C" title="Incident Details" finalized={isFinalized}>
            <ReadOnly label="Incident Description" value={d.incident?.description} />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '0 24px' }}>
              <ReadOnly label="Incident Location" value={d.incident?.location} />
              <ReadOnly label="Date & Time of Incident" value={d.caseInfo?.incidentDate ? format(new Date(d.caseInfo.incidentDate), 'MMMM dd, yyyy HH:mm') : '—'} />
              <ReadOnly label="People Involved" value={d.incident?.personsInvolved} />
            </Box>
            <Field label="Witnesses" value={d.incident?.witnesses} onChange={(v) => set('incident', 'witnesses', v)} multiline disabled={isFinalized} />
            {d.incident?.attachments?.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.5 }}>
                  Supporting Documents & Attachments
                </Typography>
                {d.incident.attachments.map((a, i) => (
                  <Chip key={i} label={`${a.name}${a.size ? ` (${(a.size / 1024).toFixed(0)} KB)` : ''}`} size="small" variant="outlined" sx={{ mr: 1, mb: 1 }} />
                ))}
              </Box>
            )}
          </SectionCard>

          {/* D. Investigation Details */}
          <SectionCard letter="D" title="Investigation Details" finalized={isFinalized}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '0 24px' }}>
              <ReadOnly label="Assigned Counsellor" value={d.investigation?.counsellorName} />
              <Field label="Investigation Start Date" type="date" value={d.investigation?.startDate} onChange={(v) => set('investigation', 'startDate', v)} disabled={isFinalized} />
              <Field label="Investigation Completion Date" type="date" value={d.investigation?.completionDate} onChange={(v) => set('investigation', 'completionDate', v)} disabled={isFinalized} />
            </Box>
            <Field label="Investigation Methodology" value={d.investigation?.methodology} onChange={(v) => set('investigation', 'methodology', v)} multiline disabled={isFinalized} />
            <Field label="People Interviewed" value={d.investigation?.peopleInterviewed} onChange={(v) => set('investigation', 'peopleInterviewed', v)} multiline disabled={isFinalized} />
            <Field label="Investigation Activities" value={d.investigation?.activities} onChange={(v) => set('investigation', 'activities', v)} multiline disabled={isFinalized} />
            <Field label="Evidence Reviewed" value={d.investigation?.evidenceReviewed} onChange={(v) => set('investigation', 'evidenceReviewed', v)} multiline disabled={isFinalized} />
          </SectionCard>

          {/* E. Evidence and Findings */}
          <SectionCard letter="E" title="Evidence and Findings" finalized={isFinalized}>
            <Field label="Evidence Description" value={d.evidence?.description} onChange={(v) => set('evidence', 'description', v)} multiline disabled={isFinalized} />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '0 24px' }}>
              <Field label="Evidence Type" value={d.evidence?.type} onChange={(v) => set('evidence', 'type', v)} disabled={isFinalized} />
              <Field label="Evidence Reference" value={d.evidence?.reference} onChange={(v) => set('evidence', 'reference', v)} disabled={isFinalized} />
            </Box>
            <Field label="Witness Statements" value={d.evidence?.witnessStatements} onChange={(v) => set('evidence', 'witnessStatements', v)} multiline disabled={isFinalized} />
            <Field label="Investigation Observations" value={d.evidence?.observations} onChange={(v) => set('evidence', 'observations', v)} multiline disabled={isFinalized} />
            <Field label="Key Findings" value={d.evidence?.keyFindings} onChange={(v) => set('evidence', 'keyFindings', v)} multiline disabled={isFinalized} />
          </SectionCard>

          {/* F. Investigation Outcome */}
          <SectionCard letter="F" title="Investigation Outcome" finalized={isFinalized}>
            <TextField
              select fullWidth size="small" label="Outcome *" value={d.outcome?.result || ''}
              onChange={(e) => set('outcome', 'result', e.target.value)} disabled={isFinalized} sx={{ mb: 2 }}
            >
              {OUTCOMES.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
            </TextField>
            <Field label="Detailed Findings *" value={d.outcome?.detailedFindings} onChange={(v) => set('outcome', 'detailedFindings', v)} multiline rows={4} disabled={isFinalized} />
            <Field label="Reason for the Conclusion" value={d.outcome?.reason} onChange={(v) => set('outcome', 'reason', v)} multiline disabled={isFinalized} />
            <Field label="Supporting Evidence" value={d.outcome?.supportingEvidence} onChange={(v) => set('outcome', 'supportingEvidence', v)} multiline disabled={isFinalized} />
            <Field label="Counsellor's Observations" value={d.outcome?.observations} onChange={(v) => set('outcome', 'observations', v)} multiline disabled={isFinalized} />
          </SectionCard>

          {/* G. Recommendations */}
          <SectionCard letter="G" title="Recommendations and Corrective Actions" finalized={isFinalized}>
            <Field label="Recommended Actions" value={d.recommendations?.actions} onChange={(v) => set('recommendations', 'actions', v)} multiline disabled={isFinalized} />
            <Field label="Corrective Measures" value={d.recommendations?.corrective} onChange={(v) => set('recommendations', 'corrective', v)} multiline disabled={isFinalized} />
            <Field label="Preventive Measures" value={d.recommendations?.preventive} onChange={(v) => set('recommendations', 'preventive', v)} multiline disabled={isFinalized} />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '0 24px' }}>
              <Field label="Responsible Department / Person" value={d.recommendations?.responsible} onChange={(v) => set('recommendations', 'responsible', v)} disabled={isFinalized} />
              <Field label="Recommended Completion Date" type="date" value={d.recommendations?.completionDate} onChange={(v) => set('recommendations', 'completionDate', v)} disabled={isFinalized} />
            </Box>
            <Field label="Follow-up Requirements" value={d.recommendations?.followUp} onChange={(v) => set('recommendations', 'followUp', v)} multiline disabled={isFinalized} />
          </SectionCard>

          {/* H. Case Closure */}
          <SectionCard letter="H" title="Case Closure Details" finalized={isFinalized}>
            <Field label="Final Resolution Summary *" value={d.closure?.summary} onChange={(v) => set('closure', 'summary', v)} multiline rows={4} disabled={isFinalized} />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '0 24px' }}>
              <Field label="Case Closure Date" type="date" value={d.closure?.closureDate || ''} onChange={(v) => set('closure', 'closureDate', v)} disabled={isFinalized} />
              <Field label="Closed By" value={d.closure?.closedBy} onChange={(v) => set('closure', 'closedBy', v)} disabled={isFinalized} />
              <TextField
                select fullWidth size="small" label="Management Review Status" value={d.closure?.managementReview || 'Pending'}
                onChange={(e) => set('closure', 'managementReview', e.target.value)} disabled={isFinalized} sx={{ mb: 2 }}
              >
                {['Pending', 'Reviewed', 'Approved', 'Requires Follow-up'].map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
              </TextField>
            </Box>
            <Field label="Additional Remarks" value={d.closure?.remarks} onChange={(v) => set('closure', 'remarks', v)} multiline disabled={isFinalized} />
          </SectionCard>

          {/* I. Counsellor Declaration */}
          <SectionCard letter="I" title="Counsellor Declaration" finalized={isFinalized}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '0 24px' }}>
              <Field label="Counsellor Name" value={d.declaration?.counsellorName} onChange={(v) => set('declaration', 'counsellorName', v)} disabled={isFinalized} />
              <Field label="Counsellor ID" value={d.declaration?.counsellorId} onChange={(v) => set('declaration', 'counsellorId', v)} disabled={isFinalized} />
            </Box>
            <ReadOnly label="Declaration Statement" value={d.declaration?.statement} />
            <Field
              label="Digital Signature (type full name to sign) *"
              value={d.declaration?.signature}
              onChange={(v) => set('declaration', 'signature', v)}
              disabled={isFinalized}
              helperText={isFinalized ? undefined : 'By typing your name you confirm the declaration above is true and correct.'}
            />
            <ReadOnly label="Report Submission Date" value={d.declaration?.submittedAt ? format(new Date(d.declaration.submittedAt), 'MMMM dd, yyyy HH:mm') : (report.submittedAt ? format(new Date(report.submittedAt), 'MMMM dd, yyyy HH:mm') : '—')} />
          </SectionCard>

          {/* Actions */}
          {!isFinalized && (
            <Paper sx={{ p: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
              <Button variant="outlined" startIcon={<Save />} onClick={handleSaveDraft} disabled={saving}>
                {saving ? 'Saving…' : 'Save Draft'}
              </Button>
              <Button variant="contained" startIcon={<Send />} onClick={() => setConfirmOpen(true)}>
                Submit Final Report
              </Button>
              <Button variant="text" startIcon={<Print />} onClick={() => navigate(`/dashboard/counsellor/cases/${id}/report/${reportId}/print`)}>
                Preview / Print
              </Button>
              <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                * Required for submission: Outcome, Detailed Findings, Resolution Summary, Signature
              </Typography>
            </Paper>
          )}
          {isFinalized && (
            <Paper sx={{ p: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
              <Button variant="contained" startIcon={<Print />} onClick={() => navigate(`/dashboard/counsellor/cases/${id}/report/${reportId}/print`)}>
                Preview / Generate PDF
              </Button>
              <Typography variant="caption" color="text.secondary">
                Version {report.version} · Last updated {report.updatedAt ? format(new Date(report.updatedAt), 'MMM dd, yyyy HH:mm') : '—'}
              </Typography>
            </Paper>
          )}
        </Box>
      </Box>

      {/* Submit confirmation */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ color: '#0F2942' }}>Submit Final Report?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            You are about to finalize <strong>Case Report v{report.version}</strong> for <strong>{c?.reportNumber}</strong>.
          </Typography>
          <List dense>
            {[
              'The report will become read-only and cannot be edited.',
              'To amend it later, a new report revision must be generated.',
              'Anonymous reporter identity will remain protected in the exported document.',
              'A PDF version will be available for authorized download and print.',
            ].map((t, i) => (
              <ListItemButton key={i} disableRipple sx={{ px: 0 }}>
                <ListItemText primary={`• ${t}`} primaryTypographyProps={{ variant: 'body2' }} />
              </ListItemButton>
            ))}
          </List>
          {missingRequired().length > 0 && (
            <Alert severity="warning" sx={{ mt: 1 }}>
              Missing required fields: {missingRequired().join('; ')}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={submitting || missingRequired().length > 0}>
            {submitting ? <CircularProgress size={20} /> : 'Confirm & Submit'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CaseReport;
