import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  Button,
  TextField,
  MenuItem,
  CircularProgress,
  Alert,
  Divider,
  Avatar,
  Skeleton,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  ArrowBack,
  VisibilityOff,
  Lock,
  Send,
  History,
  StickyNote2,
  AttachFile,
  Archive,
  Description,
  AddCircleOutline,
  Print,
  DeleteOutline,
} from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { statusLabel, statusColor, priorityMeta, CASE_STATUSES } from '../../utils/caseHelpers';

const InfoRow = ({ label, value }) => (
  <Box sx={{ mb: 1.5 }}>
    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
      {label}
    </Typography>
    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{value || '—'}</Typography>
  </Box>
);

const CaseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [sending, setSending] = useState(false);
  const [reports, setReports] = useState([]);
  const [creatingReport, setCreatingReport] = useState(false);
  const [deleteReportTarget, setDeleteReportTarget] = useState(null);
  const [deletingReport, setDeletingReport] = useState(false);

  const isCoordinator = user?.role === 'coordinator';

  useEffect(() => {
    fetchCase();
    fetchReports();
  }, [id]);

  const fetchReports = async () => {
    try {
      const res = await api.get(`/api/cases/${id}/reports`);
      setReports(res.data.data.reports || []);
    } catch {
      setReports([]);
    }
  };

  const handleGenerateReport = async () => {
    setCreatingReport(true);
    try {
      const res = await api.post(`/api/cases/${id}/reports`, {});
      navigate(`/dashboard/counsellor/cases/${id}/report/${res.data.data.report._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create report');
      setCreatingReport(false);
    }
  };

  const handleDeleteReport = async () => {
    if (!deleteReportTarget) return;
    setDeletingReport(true);
    try {
      await api.delete(`/api/cases/${id}/reports/${deleteReportTarget._id}`);
      toast.success(`Report v${deleteReportTarget.version} deleted`);
      setDeleteReportTarget(null);
      fetchReports();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete report');
    } finally {
      setDeletingReport(false);
    }
  };

  const fetchCase = async () => {
    try {
      setError('');
      const res = await api.get(`/api/cases/${id}`);
      const c = res.data.data.case;
      setCaseData(c);
      setStatus(c.status);
      setPriority(c.priority);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load case');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const res = await api.patch(`/api/cases/${id}`, {
        status: status !== caseData.status ? status : undefined,
        priority: priority !== caseData.priority ? priority : undefined,
        note: note || undefined,
      });
      setCaseData(res.data.data.case);
      setNote('');
      toast.success('Case updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update case');
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim()) return;
    setSending(true);
    try {
      await api.post(`/api/cases/${id}/messages`, { content: message.trim() });
      setMessage('');
      await fetchCase();
      toast.success('Message sent');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={250} height={48} />
        <Grid container spacing={3} sx={{ mt: 1 }}>
          <Grid item xs={12} md={8}><Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2 }} /></Grid>
          <Grid item xs={12} md={4}><Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2 }} /></Grid>
        </Grid>
      </Box>
    );
  }

  if (error || !caseData) {
    return (
      <Box>
        <Alert severity="error" sx={{ mb: 2 }}>{error || 'Case not found'}</Alert>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/dashboard/counsellor/cases')}>Back to cases</Button>
      </Box>
    );
  }

  const c = caseData;
  const pr = priorityMeta(c.priority);

  return (
    <Box>
      <Button startIcon={<ArrowBack />} onClick={() => navigate('/dashboard/counsellor/cases')} sx={{ mb: 1 }}>
        Back to Case Management
      </Button>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 0.5 }}>
        <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942' }}>
          {c.reportNumber}
        </Typography>
        {c.anonymous ? (
          <Chip
            icon={<VisibilityOff sx={{ fontSize: 15 }} />}
            label="Anonymous Report — identity protected"
            sx={{ bgcolor: '#E8EEFF', color: '#2B3A67', fontWeight: 700, border: '1px solid #C9D4F5' }}
          />
        ) : (
          <Chip icon={<Lock sx={{ fontSize: 15 }} />} label="Identified — confidential" size="small" sx={{ bgcolor: '#F4F7FA', color: '#0F2942', border: '1px solid #DCE4EC' }} />
        )}
      </Box>
      <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>{c.title}</Typography>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
        <Button
          variant="contained"
          startIcon={creatingReport ? <CircularProgress size={16} color="inherit" /> : <AddCircleOutline />}
          onClick={handleGenerateReport}
          disabled={creatingReport}
        >
          Generate Case Report
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Left column: report content + communication */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942' }}>Incident Report</Typography>
            <InfoRow label="Description" value={c.description} />
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}><InfoRow label="Category" value={c.category} /></Grid>
              <Grid item xs={12} sm={4}><InfoRow label="Severity" value={c.severity || '—'} /></Grid>
              <Grid item xs={12} sm={4}><InfoRow label="Incident Date" value={format(new Date(c.incidentDate), 'MMMM dd, yyyy')} /></Grid>
              <Grid item xs={12} sm={6}><InfoRow label="Location" value={c.location} /></Grid>
              <Grid item xs={12} sm={6}><InfoRow label="Persons Involved" value={c.personsInvolved} /></Grid>
              <Grid item xs={12} sm={6}>
                <InfoRow
                  label="Reporter"
                  value={c.anonymous ? 'Anonymous (identity withheld)' : `${c.reporterName} (${c.reporterId ? 'registered' : 'guest'})`}
                />
              </Grid>
              {c.anonymousTrackingId && (
                <Grid item xs={12} sm={6}><InfoRow label="Anonymous Tracking ID" value={c.anonymousTrackingId} /></Grid>
              )}
            </Grid>
            {c.attachments?.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Attachments / Evidence
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                  {c.attachments.map((a, i) => (
                    <Chip
                      key={i}
                      icon={<AttachFile sx={{ fontSize: 16 }} />}
                      label={`${a.name}${a.size ? ` (${(a.size / 1024).toFixed(0)} KB)` : ''}`}
                      variant="outlined"
                      component="a"
                      href="#"
                      onClick={(e) => { e.preventDefault(); toast.info('Attachment preview is a mock — file storage is simulated'); }}
                      clickable
                    />
                  ))}
                </Box>
              </Box>
            )}
          </Paper>

          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942' }}>
              Secure Communication
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
              Messages are visible only to authorized counsellors and (for identified reports) the reporter.
            </Typography>
            <Box sx={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1.5, mb: 2 }}>
              {c.messages.length === 0 && (
                <Typography variant="body2" color="text.secondary">No messages yet.</Typography>
              )}
              {c.messages.map((m) => (
                <Box
                  key={m.id}
                  sx={{
                    alignSelf: m.isCounsellor ? 'flex-start' : 'flex-end',
                    maxWidth: '85%',
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: m.isCounsellor ? '#F4F7FA' : '#E8EEFF',
                    border: '1px solid #DCE4EC',
                  }}
                >
                  <Typography variant="caption" fontWeight={700} color={m.isCounsellor ? '#0F2942' : '#2B3A67'} display="block">
                    {m.senderName}
                  </Typography>
                  <Typography variant="body2">{m.content}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                    {format(new Date(m.at), 'MMM dd, yyyy HH:mm')}
                  </Typography>
                </Box>
              ))}
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                fullWidth size="small" placeholder="Write a confidential message…"
                value={message} onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
              />
              <Button variant="contained" onClick={handleSendMessage} disabled={sending || !message.trim()}>
                <Send fontSize="small" />
              </Button>
            </Box>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942', display: 'flex', alignItems: 'center', gap: 1 }}>
              <StickyNote2 fontSize="small" /> Investigation Notes
            </Typography>
            {c.notes.map((n) => (
              <Box key={n.id} sx={{ mb: 2, p: 1.5, bgcolor: '#F4F7FA', borderRadius: 2, border: '1px solid #DCE4EC' }}>
                <Typography variant="body2">{n.content}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {n.authorName} · {format(new Date(n.at), 'MMM dd, yyyy HH:mm')}
                </Typography>
              </Box>
            ))}
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5, color: '#0F2942', display: 'flex', alignItems: 'center', gap: 1 }}>
              <Description fontSize="small" /> Case Report History
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
              Confidential investigation reports generated for this case. Drafts can be edited; finalized reports are immutable.
            </Typography>
            {reports.length === 0 && (
              <Typography variant="body2" color="text.secondary">No reports generated yet.</Typography>
            )}
            {reports.map((r) => (
              <Box
                key={r._id}
                sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', py: 1.5, borderBottom: '1px solid #DCE4EC' }}
              >
                <Box sx={{ flex: 1, minWidth: 180 }}>
                  <Typography variant="body2" fontWeight={700} color="#0F2942">
                    Report v{r.version}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Created {format(new Date(r.createdAt), 'MMM dd, yyyy')} · Updated {format(new Date(r.updatedAt), 'MMM dd, yyyy HH:mm')}
                    {r.submittedAt ? ` · Submitted ${format(new Date(r.submittedAt), 'MMM dd, yyyy')}` : ''}
                  </Typography>
                </Box>
                <Chip
                  label={r.status === 'finalized' ? 'Finalized' : 'Draft'}
                  size="small"
                  color={r.status === 'finalized' ? 'success' : 'warning'}
                  sx={{ fontWeight: 600 }}
                />
                {r.status === 'draft' ? (
                  <Button size="small" variant="outlined" onClick={() => navigate(`/dashboard/counsellor/cases/${id}/report/${r._id}`)}>
                    Edit Draft
                  </Button>
                ) : (
                  <>
                    <Button size="small" variant="outlined" onClick={() => navigate(`/dashboard/counsellor/cases/${id}/report/${r._id}`)}>
                      View
                    </Button>
                    <Button size="small" variant="contained" startIcon={<Print />} onClick={() => navigate(`/dashboard/counsellor/cases/${id}/report/${r._id}/print`)}>
                      PDF
                    </Button>
                  </>
                )}
                <Tooltip title="Delete report">
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => setDeleteReportTarget(r)}
                    aria-label={`Delete report v${r.version}`}
                  >
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            ))}
          </Paper>
        </Grid>

        {/* Right column: status management + timeline */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942' }}>Case Status</Typography>
            <Chip label={statusLabel(c.status)} color={statusColor(c.status)} sx={{ mb: 2, fontWeight: 600 }} />
            <TextField select fullWidth size="small" label="Update Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ mb: 2 }}>
              {CASE_STATUSES.map((s) => (
                <MenuItem key={s} value={s}>{statusLabel(s)}</MenuItem>
              ))}
            </TextField>
            <TextField select fullWidth size="small" label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)} sx={{ mb: 2 }}>
              {['low', 'medium', 'high', 'critical'].map((p) => (
                <MenuItem key={p} value={p} sx={{ textTransform: 'capitalize' }}>{p}</MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth size="small" multiline minRows={2} label="Add investigation note"
              value={note} onChange={(e) => setNote(e.target.value)} sx={{ mb: 2 }}
            />
            <Button fullWidth variant="contained" onClick={handleSave}>Save Changes</Button>
            {['resolved', 'closed'].includes(c.status) && c.status !== 'archived' && (
              <Button
                fullWidth variant="outlined" color="inherit" startIcon={<Archive />}
                sx={{ mt: 1, color: 'text.secondary' }}
                onClick={async () => {
                  try {
                    const res = await api.patch(`/api/cases/${id}`, { status: 'archived' });
                    setCaseData(res.data.data.case);
                    setStatus('archived');
                    toast.success('Case archived');
                  } catch (err) {
                    toast.error(err.response?.data?.message || 'Failed to archive');
                  }
                }}
              >
                Archive Case
              </Button>
            )}
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
              Assigned to: {c.assignedCounsellorName || 'Unassigned'}
            </Typography>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942', display: 'flex', alignItems: 'center', gap: 1 }}>
              <History fontSize="small" /> Timeline
            </Typography>
            {c.timeline.map((t, i) => (
              <Box key={i} sx={{ display: 'flex', gap: 1.5, mb: 1.5, position: 'relative' }}>
                <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#1E6B7B', mt: 0.7, flexShrink: 0 }} />
                <Box>
                  <Typography variant="body2">{t.event}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t.actor} · {format(new Date(t.at), 'MMM dd, yyyy HH:mm')}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Paper>
        </Grid>
      </Grid>

      <Dialog open={Boolean(deleteReportTarget)} onClose={() => !deletingReport && setDeleteReportTarget(null)}>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Case Report?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This will permanently delete <strong>Report v{deleteReportTarget?.version}</strong>
            {deleteReportTarget?.status === 'finalized' ? ' (a finalized/submitted report)' : ' (a draft)'}
            {' '}for this case. This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteReportTarget(null)} disabled={deletingReport}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteReport}
            disabled={deletingReport}
            startIcon={deletingReport ? <CircularProgress size={16} color="inherit" /> : <DeleteOutline />}
          >
            {deletingReport ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CaseDetails;
