import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Chip, Button, TextField, MenuItem,
  FormControlLabel, Checkbox, CircularProgress, Alert, Tabs, Tab,
  List, ListItem, ListItemText, ListItemAvatar, Avatar, Divider, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import {
  Send, Event, PendingActions, CheckCircle, Cancel, VisibilityOff,
  SupportAgent, Refresh,
} from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';

const CATEGORIES = [
  ['workplace_stress', 'Workplace Stress'],
  ['work_life_balance', 'Work-Life Balance'],
  ['interpersonal_conflict', 'Interpersonal Conflict'],
  ['manager_concerns', 'Manager-Related Concerns'],
  ['bullying_harassment', 'Bullying or Harassment Support'],
  ['career_concerns', 'Career-Related Concerns'],
  ['emotional_wellbeing', 'Emotional Well-being'],
  ['personal_concerns', 'Personal Concerns'],
  ['other', 'Other'],
];
const MODES = [['in_person', 'In-person'], ['video', 'Video'], ['audio', 'Audio'], ['chat', 'Chat']];

const STATUS_META = {
  pending: { label: 'Pending', color: 'warning' },
  accepted: { label: 'Accepted', color: 'info' },
  rejected: { label: 'Declined', color: 'error' },
  rescheduled: { label: 'Rescheduled', color: 'info' },
  confirmed: { label: 'Confirmed', color: 'success' },
  completed: { label: 'Completed', color: 'default' },
  cancelled: { label: 'Cancelled', color: 'error' },
};
const statusMeta = (s) => STATUS_META[s] || { label: s, color: 'default' };
const catLabel = (c) => CATEGORIES.find(([v]) => v === c)?.[1] || c;
const modeLabel = (m) => MODES.find(([v]) => v === m)?.[1] || m;

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ p: 2.5, height: '100%' }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, color: 'text.secondary' }}>
      {icon}
      <Typography variant="body2" fontWeight={600}>{label}</Typography>
    </Box>
    <Typography variant="h4" sx={{ color: color || 'primary.main', fontWeight: 700 }}>{value}</Typography>
  </Paper>
);

const Counselling = () => {
  const [tab, setTab] = useState(0);
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [counsellors, setCounsellors] = useState([]);

  // request form
  const [form, setForm] = useState({
    category: '', description: '', preferredDate: '', preferredTime: '',
    mode: 'video', preferredCounsellorId: '', confidentialityAck: false,
  });
  const [submitting, setSubmitting] = useState(false);

  // messaging
  const [msgAppt, setMsgAppt] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState('');
  const [msgLoading, setMsgLoading] = useState(false);

  // follow-up dialog
  const [followUpAppt, setFollowUpAppt] = useState(null);
  const [followUpDate, setFollowUpDate] = useState('');

  const fetchAll = useCallback(async () => {
    try {
      const [a, s, c] = await Promise.all([
        api.get('/api/counselling/my-appointments'),
        api.get('/api/counselling/counsellor/sessions'),
        api.get('/api/counselling/counsellors'),
      ]);
      setAppointments(a.data.data.appointments || []);
      setSessions(s.data.data.sessions || []);
      setCounsellors(c.data.data.counsellors || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load counselling data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const pending = appointments.filter((a) => a.status === 'pending');
  const upcoming = appointments.filter((a) => ['accepted', 'rescheduled', 'confirmed'].includes(a.status));
  const completed = appointments.filter((a) => a.status === 'completed');
  const cancelled = appointments.filter((a) => ['cancelled', 'rejected'].includes(a.status));

  const handleRequest = async (e) => {
    e.preventDefault();
    if (!form.category || !form.preferredDate || !form.preferredTime || !form.confidentialityAck) {
      toast.error('Please complete all required fields including the confidentiality acknowledgement');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/api/counselling/requests', {
        ...form,
        preferredCounsellorId: form.preferredCounsellorId || undefined,
      });
      toast.success('Counselling request submitted confidentially');
      setForm({ category: '', description: '', preferredDate: '', preferredTime: '', mode: 'video', preferredCounsellorId: '', confidentialityAck: false });
      setTab(1);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const openMessages = async (appt) => {
    setMsgAppt(appt);
    setMsgLoading(true);
    try {
      const res = await api.get(`/api/counselling/appointments/${appt._id}/messages`);
      setMessages(res.data.data.messages || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load messages');
    } finally {
      setMsgLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!msgText.trim() || !msgAppt) return;
    try {
      const res = await api.post(`/api/counselling/appointments/${msgAppt._id}/messages`, { content: msgText.trim() });
      setMessages((m) => [...m, res.data.data.message]);
      setMsgText('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    }
  };

  const handleCancel = async (appt) => {
    try {
      await api.post(`/api/counselling/my-appointments/${appt._id}/cancel`, {});
      toast.success('Appointment cancelled');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel');
    }
  };

  const handleFollowUp = async () => {
    try {
      await api.post(`/api/counselling/my-appointments/${followUpAppt._id}/follow-up`, {
        preferredDate: followUpDate || undefined,
      });
      toast.success('Follow-up request sent to your counsellor');
      setFollowUpAppt(null);
      setFollowUpDate('');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to request follow-up');
    }
  };

  const ApptRow = ({ a }) => {
    const meta = statusMeta(a.status);
    const when = a.scheduledDate
      ? `${format(new Date(a.scheduledDate), 'EEE, MMM dd, yyyy')} · ${a.scheduledTime}`
      : `Preferred: ${a.preferredDate ? format(new Date(a.preferredDate), 'EEE, MMM dd, yyyy') : '—'} · ${a.preferredTime}`;
    return (
      <ListItem
        key={a._id}
        secondaryAction={
          <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
            {['pending', 'accepted', 'rescheduled', 'confirmed'].includes(a.status) && (
              <Tooltip title="Private messages">
                <IconButton size="small" onClick={() => openMessages(a)}><SupportAgent fontSize="small" /></IconButton>
              </Tooltip>
            )}
            {['confirmed', 'rescheduled', 'completed'].includes(a.status) && (
              <Tooltip title="Request follow-up">
                <IconButton size="small" color="secondary" onClick={() => { setFollowUpAppt(a); setFollowUpDate(''); }}><Refresh fontSize="small" /></IconButton>
              </Tooltip>
            )}
            {['pending', 'accepted', 'rescheduled', 'confirmed'].includes(a.status) && (
              <Tooltip title="Cancel">
                <IconButton size="small" color="error" onClick={() => handleCancel(a)}><Cancel fontSize="small" /></IconButton>
              </Tooltip>
            )}
          </Box>
        }
      >
        <ListItemAvatar><Avatar sx={{ bgcolor: '#1E6B7B' }}>{catLabel(a.category)[0]}</Avatar></ListItemAvatar>
        <ListItemText
          primary={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="body2" fontWeight={700}>{catLabel(a.category)}</Typography>
              <Chip size="small" label={meta.label} color={meta.color} />
              {a.followUpRequired && <Chip size="small" label="Follow-up" color="secondary" variant="outlined" />}
            </Box>
          }
          secondary={`${a.appointmentId} · ${modeLabel(a.mode)} · ${when}${a.counsellor?.name ? ` · ${a.counsellor.name}` : ''}`}
        />
      </ListItem>
    );
  };

  if (loading) return <Box sx={{ p: 3 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942', mb: 0.5 }}>
        Confidential Counselling
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Request private counselling support — completely separate from incident reporting.
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard icon={<PendingActions />} label="Pending" value={pending.length} color="#9A5B13" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<Event />} label="Upcoming" value={upcoming.length} color="#1E6B7B" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<CheckCircle />} label="Completed" value={completed.length} color="#1B6B4A" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<Cancel />} label="Cancelled" value={cancelled.length} color="#B42318" /></Grid>
      </Grid>

      <Paper sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ px: 2, borderBottom: '1px solid #DCE4EC' }}>
          <Tab label="Request Counselling" />
          <Tab label={`My Requests (${appointments.length})`} />
          <Tab label={`Session History (${sessions.length})`} />
        </Tabs>
        <Box sx={{ p: 3 }}>
          {tab === 0 && (
            <Box component="form" onSubmit={handleRequest} sx={{ maxWidth: 720 }}>
              <Alert severity="info" icon={<VisibilityOff />} sx={{ mb: 3 }}>
                Your request is confidential. It is <strong>not</strong> an incident report and will never be
                converted into one without your explicit consent.
              </Alert>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField select fullWidth required label="Counselling Category *" value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField select fullWidth label="Preferred Counsellor (optional)" value={form.preferredCounsellorId}
                    onChange={(e) => setForm({ ...form, preferredCounsellorId: e.target.value })}>
                    <MenuItem value="">Any available counsellor</MenuItem>
                    {counsellors.map((c) => <MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth multiline minRows={2} label="Brief Description (optional)"
                    value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                    helperText="Share only what you're comfortable with — this stays confidential." />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth required type="date" label="Preferred Date *" InputLabelProps={{ shrink: true }}
                    inputProps={{ min: new Date().toISOString().slice(0, 10) }}
                    value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth required type="time" label="Preferred Time *" InputLabelProps={{ shrink: true }}
                    value={form.preferredTime} onChange={(e) => setForm({ ...form, preferredTime: e.target.value })} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField select fullWidth label="Mode" value={form.mode}
                    onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                    {MODES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel
                    control={<Checkbox checked={form.confidentialityAck} onChange={(e) => setForm({ ...form, confidentialityAck: e.target.checked })} />}
                    label="I understand this counselling request is confidential and separate from incident reporting. *"
                  />
                </Grid>
                <Grid item xs={12}>
                  <Button type="submit" variant="contained" size="large" disabled={submitting}
                    startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <Send />}>
                    {submitting ? 'Submitting…' : 'Submit Request'}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          )}

          {tab === 1 && (
            appointments.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No counselling requests yet.</Typography>
            ) : (
              <List disablePadding>
                {pending.length + upcoming.length + completed.length + cancelled.length > 0 && (
                  <>
                    {upcoming.length > 0 && <Typography variant="subtitle2" sx={{ mt: 1, mb: 0.5, color: '#0F2942' }}>Upcoming</Typography>}
                    {upcoming.map((a) => <ApptRow key={a._id} a={a} />)}
                    {pending.length > 0 && <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5, color: '#0F2942' }}>Pending Requests</Typography>}
                    {pending.map((a) => <ApptRow key={a._id} a={a} />)}
                    {completed.length > 0 && <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5, color: '#0F2942' }}>Completed</Typography>}
                    {completed.map((a) => <ApptRow key={a._id} a={a} />)}
                    {cancelled.length > 0 && <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5, color: '#0F2942' }}>Cancelled / Declined</Typography>}
                    {cancelled.map((a) => <ApptRow key={a._id} a={a} />)}
                  </>
                )}
              </List>
            )
          )}

          {tab === 2 && (
            sessions.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No completed sessions yet.</Typography>
            ) : (
              <List disablePadding>
                {sessions.map((s) => (
                  <ListItem key={s._id} divider>
                    <ListItemAvatar><Avatar sx={{ bgcolor: '#1B6B4A' }}><CheckCircle fontSize="small" /></Avatar></ListItemAvatar>
                    <ListItemText
                      primary={`${catLabel(s.category)} · ${format(new Date(s.sessionDate), 'MMM dd, yyyy')} · ${s.durationMinutes} min`}
                      secondary={`Session ${s.sessionId} · Counsellor: ${s.counsellorId?.name || '—'}${s.followUpRequired ? ' · Follow-up required' : ''}`}
                    />
                    <Chip size="small" label={s.status === 'finalized' ? 'Finalized' : 'Draft'} color={s.status === 'finalized' ? 'success' : 'warning'} />
                  </ListItem>
                ))}
              </List>
            )
          )}
        </Box>
      </Paper>

      {/* Messages dialog */}
      <Dialog open={Boolean(msgAppt)} onClose={() => setMsgAppt(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Private Messages — {msgAppt?.appointmentId}
        </DialogTitle>
        <DialogContent dividers sx={{ maxHeight: 400 }}>
          {msgLoading ? <CircularProgress size={20} /> : messages.length === 0 ? (
            <Typography variant="body2" color="text.secondary">No messages yet. Say hello to your counsellor.</Typography>
          ) : (
            messages.map((m) => (
              <Box key={m.id} sx={{ display: 'flex', justifyContent: m.isMine ? 'flex-end' : 'flex-start', mb: 1.5 }}>
                <Box sx={{
                  maxWidth: '80%', px: 1.5, py: 1, borderRadius: 2,
                  bgcolor: m.isMine ? '#1E6B7B' : '#F4F7FA',
                  color: m.isMine ? '#fff' : '#16202A',
                }}>
                  <Typography variant="body2">{m.content}</Typography>
                  <Typography variant="caption" sx={{ opacity: 0.75, display: 'block', mt: 0.5 }}>
                    {m.senderName} · {format(new Date(m.at), 'MMM dd, HH:mm')}{m.isMine ? (m.read ? ' · Read' : ' · Sent') : ''}
                  </Typography>
                </Box>
              </Box>
            ))
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <TextField fullWidth size="small" placeholder="Type a confidential message…" value={msgText}
            onChange={(e) => setMsgText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()} />
          <IconButton color="primary" onClick={sendMessage} disabled={!msgText.trim()}><Send /></IconButton>
        </DialogActions>
      </Dialog>

      {/* Follow-up dialog */}
      <Dialog open={Boolean(followUpAppt)} onClose={() => setFollowUpAppt(null)}>
        <DialogTitle sx={{ fontWeight: 700 }}>Request Follow-up</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Ask your counsellor to schedule a follow-up session{followUpAppt ? ` for ${followUpAppt.appointmentId}` : ''}.
          </Typography>
          <TextField fullWidth type="date" label="Preferred follow-up date (optional)" InputLabelProps={{ shrink: true }}
            value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFollowUpAppt(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleFollowUp}>Send Request</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Counselling;
