import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Chip, Button, TextField, MenuItem,
  CircularProgress, Alert, Tabs, Tab, List, ListItem, ListItemText,
  ListItemAvatar, Avatar, Dialog, DialogTitle, DialogContent, DialogActions,
  RadioGroup, FormControlLabel, Radio, FormControl, FormLabel, InputAdornment,
} from '@mui/material';
import {
  Feedback as FeedbackIcon, Send, VisibilityOff, TrackChanges,
  CheckCircle, PendingActions, ErrorOutline,
} from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';

const CATEGORIES = [
  ['workplace_environment', 'Workplace Environment'],
  ['management_leadership', 'Management & Leadership'],
  ['employee_experience', 'Employee Experience'],
  ['work_culture', 'Work Culture'],
  ['team_collaboration', 'Team Collaboration'],
  ['communication', 'Communication'],
  ['hr_policies', 'HR Policies'],
  ['training_development', 'Training & Development'],
  ['facilities_infrastructure', 'Facilities & Infrastructure'],
  ['employee_benefits', 'Employee Benefits'],
  ['work_life_balance', 'Work-Life Balance'],
  ['process_improvement', 'Process Improvement'],
  ['other', 'Other'],
];
const catLabel = (c) => CATEGORIES.find(([v]) => v === c)?.[1] || c;

const STATUS_META = {
  received: { label: 'Received', color: 'info', icon: <PendingActions fontSize="small" /> },
  under_review: { label: 'Under Review', color: 'warning', icon: <PendingActions fontSize="small" /> },
  action_required: { label: 'Action Required', color: 'secondary', icon: <ErrorOutline fontSize="small" /> },
  action_taken: { label: 'Action Taken', color: 'primary', icon: <CheckCircle fontSize="small" /> },
  completed: { label: 'Completed', color: 'success', icon: <CheckCircle fontSize="small" /> },
};
const statusMeta = (s) => STATUS_META[s] || { label: s, color: 'default' };

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ p: 2.5, height: '100%' }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, color: 'text.secondary' }}>
      {icon}
      <Typography variant="body2" fontWeight={600}>{label}</Typography>
    </Box>
    <Typography variant="h4" sx={{ color: color || 'primary.main', fontWeight: 700 }}>{value}</Typography>
  </Paper>
);

const Feedback = () => {
  const [tab, setTab] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    title: '', category: '', description: '', department: '', relatedArea: '',
    submissionType: 'identified',
  });
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [lastToken, setLastToken] = useState(null);

  const [detail, setDetail] = useState(null);
  const [trackToken, setTrackToken] = useState('');
  const [tracked, setTracked] = useState(null);
  const [tracking, setTracking] = useState(false);

  const fetchMine = useCallback(async () => {
    try {
      const res = await api.get('/api/feedback/my');
      setItems(res.data.data.feedback || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load feedback');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMine(); }, [fetchMine]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.category || !form.description.trim()) {
      toast.error('Please fill in title, category and description');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/api/feedback', {
        ...form,
        attachments: files.map((f) => ({ name: f.name, size: f.size, mimeType: f.type })),
      });
      const fb = res.data.data.feedback;
      toast.success('Feedback submitted — thank you!');
      if (fb.trackingToken) setLastToken(fb.trackingToken);
      setForm({ title: '', category: '', description: '', department: '', relatedArea: '', submissionType: 'identified' });
      setFiles([]);
      setTab(1);
      fetchMine();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  const openDetail = async (item) => {
    try {
      const res = await api.get(`/api/feedback/my/${item._id}`);
      setDetail(res.data.data.feedback);
    } catch {
      setDetail(item);
    }
  };

  const handleTrack = async () => {
    if (!trackToken.trim()) return;
    setTracking(true);
    try {
      const res = await api.get(`/api/feedback/track/${trackToken.trim()}`);
      setTracked(res.data.data.feedback);
    } catch {
      toast.error('No feedback found for that tracking token');
      setTracked(null);
    } finally {
      setTracking(false);
    }
  };

  const counts = {
    total: items.length,
    open: items.filter((i) => ['received', 'under_review', 'action_required'].includes(i.status)).length,
    done: items.filter((i) => ['action_taken', 'completed'].includes(i.status)).length,
  };

  if (loading) return <Box sx={{ p: 3 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942', mb: 0.5 }}>Employee Feedback</Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Share your opinions, suggestions and experiences to help us improve the workplace. This is
        separate from incident reporting and counselling.
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard icon={<FeedbackIcon />} label="My Feedback" value={counts.total} /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<PendingActions />} label="In Progress" value={counts.open} color="#9A5B13" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<CheckCircle />} label="Resolved" value={counts.done} color="#1B6B4A" /></Grid>
      </Grid>

      {lastToken && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setLastToken(null)}>
          Your anonymous feedback was submitted. Save this tracking token to check its status later:{' '}
          <strong>{lastToken}</strong>
        </Alert>
      )}

      <Paper sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ px: 2, borderBottom: '1px solid #DCE4EC' }}>
          <Tab label="Submit Feedback" />
          <Tab label={`My Feedback (${items.length})`} />
          <Tab label="Track Anonymous" />
        </Tabs>
        <Box sx={{ p: 3 }}>
          {tab === 0 && (
            <Box component="form" onSubmit={handleSubmit} sx={{ maxWidth: 720 }}>
              <Alert severity="info" icon={<FeedbackIcon />} sx={{ mb: 3 }}>
                Feedback is for opinions, suggestions and experiences — not for reporting incidents
                or personal counselling matters.
              </Alert>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField fullWidth required label="Feedback Title *" value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField select fullWidth required label="Category *" value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl component="fieldset">
                    <FormLabel component="legend" sx={{ fontSize: 13, mb: 0.5 }}>Submission Type</FormLabel>
                    <RadioGroup row value={form.submissionType}
                      onChange={(e) => setForm({ ...form, submissionType: e.target.value })}>
                      <FormControlLabel value="identified" control={<Radio size="small" />} label="Identified" />
                      <FormControlLabel value="anonymous" control={<Radio size="small" />} label={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <VisibilityOff fontSize="inherit" /> Anonymous
                        </Box>
                      } />
                    </RadioGroup>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth multiline minRows={4} required label="Detailed Feedback *"
                    value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                    helperText="Share your experience, suggestion or concern in detail." />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth label="Department (optional)" value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth label="Related Area (optional)" value={form.relatedArea}
                    onChange={(e) => setForm({ ...form, relatedArea: e.target.value })}
                    helperText="e.g. break room, appraisal process" />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Button component="label" variant="outlined" fullHeight sx={{ py: 1 }}>
                    Attach file (optional)
                    <input hidden type="file" multiple onChange={(e) => setFiles([...e.target.files].slice(0, 3))} />
                  </Button>
                  {files.length > 0 && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      {files.map((f) => f.name).join(', ')}
                    </Typography>
                  )}
                </Grid>
                <Grid item xs={12}>
                  <Alert severity="warning" sx={{ fontSize: 12 }}>
                    <strong>Identified</strong> — management can see your name and may respond directly.
                    <strong> Anonymous</strong> — your identity is hidden from administrators; you'll get a
                    tracking token to check status. Anonymous feedback cannot receive direct responses.
                  </Alert>
                </Grid>
                <Grid item xs={12}>
                  <Button type="submit" variant="contained" size="large" disabled={submitting}
                    startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <Send />}>
                    {submitting ? 'Submitting…' : 'Submit Feedback'}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          )}

          {tab === 1 && (
            items.length === 0 ? (
              <Typography variant="body2" color="text.secondary">You haven't submitted any feedback yet.</Typography>
            ) : (
              <List disablePadding>
                {items.map((i) => {
                  const meta = statusMeta(i.status);
                  return (
                    <ListItem key={i._id} divider button onClick={() => openDetail(i)}
                      secondaryAction={
                        <Chip size="small" label={meta.label} color={meta.color}
                          icon={meta.icon || undefined} />
                      }
                    >
                      <ListItemAvatar><Avatar sx={{ bgcolor: '#1E6B7B' }}>{catLabel(i.category)[0]}</Avatar></ListItemAvatar>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                            <Typography variant="body2" fontWeight={700}>{i.title}</Typography>
                            {i.submissionType === 'anonymous' && (
                              <Chip size="small" icon={<VisibilityOff />} label="Anonymous" variant="outlined" />
                            )}
                          </Box>
                        }
                        secondary={`${i.feedbackId} · ${catLabel(i.category)} · ${format(new Date(i.createdAt), 'MMM dd, yyyy')} · Updated ${format(new Date(i.updatedAt), 'MMM dd, yyyy')}`}
                      />
                    </ListItem>
                  );
                })}
              </List>
            )
          )}

          {tab === 2 && (
            <Box sx={{ maxWidth: 560 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Enter the tracking token you received when submitting anonymous feedback to check its status.
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
                <TextField fullWidth size="small" placeholder="Tracking token" value={trackToken}
                  onChange={(e) => setTrackToken(e.target.value)}
                  InputProps={{ startAdornment: <InputAdornment position="start"><TrackChanges fontSize="small" /></InputAdornment> }} />
                <Button variant="contained" onClick={handleTrack} disabled={tracking || !trackToken.trim()}>
                  {tracking ? 'Checking…' : 'Track'}
                </Button>
              </Box>
              {tracked && (
                <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Typography variant="subtitle1" fontWeight={700}>{tracked.feedbackId}</Typography>
                    <Chip size="small" label={statusMeta(tracked.status).label} color={statusMeta(tracked.status).color} />
                  </Box>
                  <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>{tracked.title}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {catLabel(tracked.category)} · Submitted {format(new Date(tracked.createdAt), 'MMM dd, yyyy')}
                  </Typography>
                  {tracked.responses?.length > 0 && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Management Responses</Typography>
                      {tracked.responses.map((r, idx) => (
                        <Alert key={idx} severity="info" sx={{ mb: 1, fontSize: 13 }}>
                          {r.message}
                          {r.actionTaken && <Typography variant="caption" display="block">Action: {r.actionTaken}</Typography>}
                        </Alert>
                      ))}
                    </Box>
                  )}
                </Paper>
              )}
            </Box>
          )}
        </Box>
      </Paper>

      {/* Detail dialog */}
      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{detail?.title}</DialogTitle>
        <DialogContent dividers>
          {detail && (
            <>
              <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                <Chip size="small" label={statusMeta(detail.status).label} color={statusMeta(detail.status).color} />
                <Chip size="small" variant="outlined" label={catLabel(detail.category)} />
                {detail.submissionType === 'anonymous' && <Chip size="small" icon={<VisibilityOff />} label="Anonymous" />}
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                {detail.feedbackId} · Submitted {format(new Date(detail.createdAt), 'MMM dd, yyyy')}
                {detail.department ? ` · ${detail.department}` : ''}
                {detail.relatedArea ? ` · ${detail.relatedArea}` : ''}
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>{detail.description}</Typography>
              {detail.responses?.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Management Responses</Typography>
                  {detail.responses.map((r, idx) => (
                    <Alert key={idx} severity="success" sx={{ mb: 1, fontSize: 13 }}>
                      <strong>{r.message}</strong>
                      {r.actionTaken && <Typography variant="caption" display="block">Action taken: {r.actionTaken}</Typography>}
                      <Typography variant="caption" display="block" color="text.secondary">
                        {r.respondedBy} · {format(new Date(r.respondedAt), 'MMM dd, yyyy')}
                      </Typography>
                    </Alert>
                  ))}
                </Box>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setDetail(null)}>Close</Button></DialogActions>
      </Dialog>
    </Box>
  );
};

export default Feedback;
