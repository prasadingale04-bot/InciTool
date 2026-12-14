import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Chip, Button, TextField, MenuItem,
  CircularProgress, Alert, Tabs, Tab, List, ListItem, ListItemText,
  ListItemAvatar, Avatar, IconButton, Tooltip, Dialog, DialogTitle,
  DialogContent, DialogActions, Checkbox, FormControlLabel, Divider,
} from '@mui/material';
import {
  Event, PendingActions, CheckCircle, Cancel, Send, Edit, DeleteOutline,
  Add, Schedule, Message,
} from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';

const CATEGORIES = [
  ['workplace_stress', 'Workplace Stress'], ['work_life_balance', 'Work-Life Balance'],
  ['interpersonal_conflict', 'Interpersonal Conflict'], ['manager_concerns', 'Manager Concerns'],
  ['bullying_harassment', 'Bullying/Harassment'], ['career_concerns', 'Career Concerns'],
  ['emotional_wellbeing', 'Emotional Well-being'], ['personal_concerns', 'Personal Concerns'],
  ['other', 'Other'],
];
const catLabel = (c) => CATEGORIES.find(([v]) => v === c)?.[1] || c;
const modeLabel = (m) => ({ in_person: 'In-person', video: 'Video', audio: 'Audio', chat: 'Chat' }[m] || m);
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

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

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ p: 2.5, height: '100%' }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, color: 'text.secondary' }}>
      {icon}
      <Typography variant="body2" fontWeight={600}>{label}</Typography>
    </Box>
    <Typography variant="h4" sx={{ color: color || 'primary.main', fontWeight: 700 }}>{value}</Typography>
  </Paper>
);

const CounsellingManagement = () => {
  const [tab, setTab] = useState(0);
  const [appointments, setAppointments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);

  // action dialogs
  const [actionAppt, setActionAppt] = useState(null); // {appt, action}
  const [actionForm, setActionForm] = useState({ reason: '', date: '', time: '', note: '' });
  const [busy, setBusy] = useState(false);

  // session dialog
  const [sessionAppt, setSessionAppt] = useState(null);
  const [sessionForm, setSessionForm] = useState({});
  const [editSession, setEditSession] = useState(null);

  // messages
  const [msgAppt, setMsgAppt] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState('');

  const fetchAll = useCallback(async () => {
    try {
      const [a, s, av] = await Promise.all([
        api.get('/api/counselling/counsellor/appointments'),
        api.get('/api/counselling/counsellor/sessions'),
        api.get('/api/counselling/counsellor/availability'),
      ]);
      setAppointments(a.data.data.appointments || []);
      setSessions(s.data.data.sessions || []);
      setAvailability(av.data.data.availability);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const pending = appointments.filter((a) => a.status === 'pending');
  const accepted = appointments.filter((a) => a.status === 'accepted');
  const upcoming = appointments.filter((a) => ['rescheduled', 'confirmed'].includes(a.status));
  const todayStr = new Date().toDateString();
  const todayAppts = upcoming.filter((a) => a.scheduledDate && new Date(a.scheduledDate).toDateString() === todayStr);
  const completed = appointments.filter((a) => a.status === 'completed');
  const cancelled = appointments.filter((a) => ['cancelled', 'rejected'].includes(a.status));
  const followUps = appointments.filter((a) => a.followUpRequired && a.status !== 'completed');

  const openAction = (appt, action) => {
    setActionAppt({ appt, action });
    setActionForm({ reason: '', date: appt.scheduledDate ? format(new Date(appt.scheduledDate), 'yyyy-MM-dd') : '', time: appt.scheduledTime || '10:00', note: '' });
  };

  const submitAction = async () => {
    if (!actionAppt) return;
    const { appt, action } = actionAppt;
    setBusy(true);
    try {
      const body = {};
      if (action === 'reject') body.reason = actionForm.reason || 'Declined by counsellor';
      if (['confirm', 'reschedule'].includes(action)) { body.date = actionForm.date; body.time = actionForm.time; if (actionForm.note) body.note = actionForm.note; }
      await api.post(`/api/counselling/counsellor/appointments/${appt._id}/${action}`, body);
      toast.success(`Appointment ${action}d`);
      setActionAppt(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action}`);
    } finally {
      setBusy(false);
    }
  };

  const openMessages = async (appt) => {
    setMsgAppt(appt);
    try {
      const res = await api.get(`/api/counselling/appointments/${appt._id}/messages`);
      setMessages(res.data.data.messages || []);
    } catch { setMessages([]); }
  };

  const sendMessage = async () => {
    if (!msgText.trim() || !msgAppt) return;
    try {
      const res = await api.post(`/api/counselling/appointments/${msgAppt._id}/messages`, { content: msgText.trim() });
      setMessages((m) => [...m, res.data.data.message]);
      setMsgText('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send');
    }
  };

  const openSessionForm = (appt) => {
    setSessionAppt(appt);
    setSessionForm({
      sessionDate: appt.scheduledDate ? format(new Date(appt.scheduledDate), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'),
      durationMinutes: appt.durationMinutes || 60,
      discussionSummary: '', supportProvided: '', suggestedActions: '',
      followUpRequired: false, nextAppointmentDate: '', privateNotes: '', status: 'draft',
    });
  };

  const submitSession = async () => {
    setBusy(true);
    try {
      const payload = { ...sessionForm, nextAppointmentDate: sessionForm.nextAppointmentDate || undefined };
      if (editSession) {
        await api.put(`/api/counselling/counsellor/sessions/${editSession._id}`, payload);
        toast.success('Session record updated');
      } else {
        await api.post(`/api/counselling/counsellor/appointments/${sessionAppt._id}/session`, payload);
        toast.success('Session record saved');
      }
      setSessionAppt(null);
      setEditSession(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save session');
    } finally {
      setBusy(false);
    }
  };

  const saveAvailability = async () => {
    setBusy(true);
    try {
      const res = await api.put('/api/counselling/counsellor/availability', availability);
      setAvailability(res.data.data.availability);
      toast.success('Availability saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save availability');
    } finally {
      setBusy(false);
    }
  };

  const ApptCard = ({ a, actions = true }) => {
    const meta = statusMeta(a.status);
    return (
      <Paper variant="outlined" sx={{ p: 2, mb: 1.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap' }}>
          <Box sx={{ flex: 1, minWidth: 200 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
              <Typography variant="body2" fontWeight={700} color="#0F2942">{catLabel(a.category)}</Typography>
              <Chip size="small" label={meta.label} color={meta.color} />
              <Chip size="small" variant="outlined" label={modeLabel(a.mode)} />
              {a.followUpRequired && <Chip size="small" color="secondary" label="Follow-up" />}
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              {a.appointmentId}
              {a.employee?.name ? ` · ${a.employee.name}` : ''}
              {a.scheduledDate ? ` · ${format(new Date(a.scheduledDate), 'EEE, MMM dd, yyyy')} ${a.scheduledTime}` : ` · Prefers ${a.preferredTime}`}
              {a.counsellor?.name ? ` · ${a.counsellor.name}` : ' · Unassigned'}
            </Typography>
            {a.description && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, fontStyle: 'italic' }}>
                “{a.description}”
              </Typography>
            )}
            {a.rejectReason && <Typography variant="caption" color="error" sx={{ display: 'block' }}>Reason: {a.rejectReason}</Typography>}
          </Box>
          {actions && (
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {a.status === 'pending' && (
                <>
                  <Button size="small" variant="contained" color="success" onClick={() => openAction(a, 'accept')}>Accept</Button>
                  <Button size="small" variant="outlined" color="error" onClick={() => openAction(a, 'reject')}>Reject</Button>
                </>
              )}
              {['accepted', 'rescheduled'].includes(a.status) && (
                <Button size="small" variant="contained" onClick={() => openAction(a, 'confirm')}>Confirm Slot</Button>
              )}
              {['confirmed', 'rescheduled'].includes(a.status) && (
                <>
                  <Button size="small" variant="outlined" onClick={() => openAction(a, 'reschedule')}>Reschedule</Button>
                  <Button size="small" variant="contained" color="success" onClick={async () => {
                    try { await api.post(`/api/counselling/counsellor/appointments/${a._id}/complete`, {}); toast.success('Marked completed'); fetchAll(); }
                    catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
                  }}>Complete</Button>
                  <Button size="small" variant="outlined" color="secondary" onClick={() => openSessionForm(a)}>Session Record</Button>
                </>
              )}
              {['accepted', 'rescheduled', 'confirmed'].includes(a.status) && (
                <Button size="small" variant="outlined" color="error" onClick={() => openAction(a, 'cancel')}>Cancel</Button>
              )}
              <IconButton size="small" onClick={() => openMessages(a)} title="Messages"><Message fontSize="small" /></IconButton>
            </Box>
          )}
        </Box>
      </Paper>
    );
  };

  const Section = ({ title, items, empty }) => (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1, color: '#0F2942' }}>{title} ({items.length})</Typography>
      {items.length === 0 ? <Typography variant="body2" color="text.secondary">{empty}</Typography> : items.map((a) => <ApptCard key={a._id} a={a} />)}
    </Box>
  );

  if (loading) return <Box sx={{ p: 3 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942', mb: 0.5 }}>Counselling Management</Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Manage confidential counselling requests, appointments, availability and session records.
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard icon={<PendingActions />} label="New Requests" value={pending.length} color="#9A5B13" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<Event />} label="Today's Appointments" value={todayAppts.length} color="#1E6B7B" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<Schedule />} label="Upcoming" value={upcoming.length} /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<CheckCircle />} label="Completed" value={completed.length} color="#1B6B4A" /></Grid>
      </Grid>

      <Paper sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ px: 2, borderBottom: '1px solid #DCE4EC' }}>
          <Tab label="Requests & Appointments" />
          <Tab label={`Availability (${availability ? (availability.workingDays || []).length : 0} days)`} />
          <Tab label={`Session Records (${sessions.length})`} />
        </Tabs>
        <Box sx={{ p: 3 }}>
          {tab === 0 && (
            <>
              {followUps.length > 0 && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  {followUps.length} appointment{followUps.length > 1 ? 's' : ''} flagged for follow-up.
                </Alert>
              )}
              <Section title="New Requests (assigned to you)" items={pending} empty="No requests assigned to you. The Counselling Administrator assigns counselling requests." />
              <Section title="Accepted — awaiting confirmation" items={accepted} empty="None." />
              <Section title="Upcoming Appointments" items={upcoming} empty="No upcoming appointments." />
              <Section title="Completed Sessions" items={completed} empty="None completed yet." actions={false} />
              <Section title="Cancelled / Declined" items={cancelled} empty="None." actions={false} />
            </>
          )}

          {tab === 1 && availability && (
            <Box sx={{ maxWidth: 640 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Working Days</Typography>
              <Box sx={{ display: 'flex', gap: 1, mb: 3, flexWrap: 'wrap' }}>
                {DAY_NAMES.map((d, i) => (
                  <Chip
                    key={d}
                    label={d}
                    clickable
                    color={(availability.workingDays || []).includes(i) ? 'primary' : 'default'}
                    variant={(availability.workingDays || []).includes(i) ? 'filled' : 'outlined'}
                    onClick={() => {
                      const days = availability.workingDays || [];
                      setAvailability({
                        ...availability,
                        workingDays: days.includes(i) ? days.filter((x) => x !== i) : [...days, i].sort(),
                      });
                    }}
                  />
                ))}
              </Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Available Time Slots</Typography>
              {(availability.timeSlots || []).map((s, i) => (
                <Box key={i} sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
                  <TextField size="small" type="time" label="From" InputLabelProps={{ shrink: true }} value={s.start}
                    onChange={(e) => {
                      const slots = [...availability.timeSlots]; slots[i] = { ...s, start: e.target.value };
                      setAvailability({ ...availability, timeSlots: slots });
                    }} />
                  <TextField size="small" type="time" label="To" InputLabelProps={{ shrink: true }} value={s.end}
                    onChange={(e) => {
                      const slots = [...availability.timeSlots]; slots[i] = { ...s, end: e.target.value };
                      setAvailability({ ...availability, timeSlots: slots });
                    }} />
                  <IconButton size="small" color="error" onClick={() => {
                    setAvailability({ ...availability, timeSlots: availability.timeSlots.filter((_, x) => x !== i) });
                  }}><DeleteOutline fontSize="small" /></IconButton>
                </Box>
              ))}
              <Button size="small" startIcon={<Add />} onClick={() => setAvailability({ ...availability, timeSlots: [...(availability.timeSlots || []), { start: '09:00', end: '17:00' }] })} sx={{ mb: 3 }}>
                Add Slot
              </Button>
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" type="number" label="Session Duration (minutes)" value={availability.defaultDurationMinutes}
                    onChange={(e) => setAvailability({ ...availability, defaultDurationMinutes: Number(e.target.value) })} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" type="date" label="Add Unavailable Date" InputLabelProps={{ shrink: true }}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      const dates = [...(availability.unavailableDates || []), e.target.value];
                      setAvailability({ ...availability, unavailableDates: dates });
                      e.target.value = '';
                    }} />
                </Grid>
              </Grid>
              {(availability.unavailableDates || []).length > 0 && (
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 3 }}>
                  {availability.unavailableDates.map((d, i) => (
                    <Chip key={i} size="small" label={format(new Date(d), 'MMM dd, yyyy')} onDelete={() => {
                      setAvailability({ ...availability, unavailableDates: availability.unavailableDates.filter((_, x) => x !== i) });
                    }} />
                  ))}
                </Box>
              )}
              <Button variant="contained" onClick={saveAvailability} disabled={busy}>Save Availability</Button>
            </Box>
          )}

          {tab === 2 && (
            sessions.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No session records yet. Complete an appointment, then create a session record.</Typography>
            ) : (
              <List disablePadding>
                {sessions.map((s) => (
                  <ListItem key={s._id} divider
                    secondaryAction={
                      <Button size="small" startIcon={<Edit />} onClick={() => {
                        setEditSession(s); setSessionAppt(null);
                        setSessionForm({
                          sessionDate: format(new Date(s.sessionDate), 'yyyy-MM-dd'),
                          durationMinutes: s.durationMinutes,
                          discussionSummary: s.discussionSummary || '', supportProvided: s.supportProvided || '',
                          suggestedActions: s.suggestedActions || '', followUpRequired: !!s.followUpRequired,
                          nextAppointmentDate: s.nextAppointmentDate ? format(new Date(s.nextAppointmentDate), 'yyyy-MM-dd') : '',
                          privateNotes: s.privateNotes || '', status: s.status,
                        });
                      }}>Edit</Button>
                    }
                  >
                    <ListItemAvatar><Avatar sx={{ bgcolor: '#1E6B7B' }}>{s.sessionId.slice(0, 1)}</Avatar></ListItemAvatar>
                    <ListItemText
                      primary={`${catLabel(s.category)} · ${format(new Date(s.sessionDate), 'MMM dd, yyyy')} · ${s.durationMinutes} min`}
                      secondary={`${s.sessionId} · Employee: ${s.employeeId?.name || '—'}${s.followUpRequired ? ' · Follow-up required' : ''}`}
                    />
                    <Chip size="small" label={s.status === 'finalized' ? 'Finalized' : 'Draft'} color={s.status === 'finalized' ? 'success' : 'warning'} />
                  </ListItem>
                ))}
              </List>
            )
          )}
        </Box>
      </Paper>

      {/* Action dialog (accept/reject/confirm/reschedule/cancel) */}
      <Dialog open={Boolean(actionAppt)} onClose={() => !busy && setActionAppt(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, textTransform: 'capitalize' }}>
          {actionAppt?.action} Appointment
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {actionAppt?.appt?.appointmentId} — {actionAppt?.appt?.employee?.name}
          </Typography>
          {['reject', 'cancel'].includes(actionAppt?.action) && (
            <TextField fullWidth multiline minRows={2} label="Reason" value={actionForm.reason}
              onChange={(e) => setActionForm({ ...actionForm, reason: e.target.value })} />
          )}
          {['confirm', 'reschedule'].includes(actionAppt?.action) && (
            <>
              <Grid container spacing={2}>
                <Grid item xs={12}><TextField fullWidth type="date" label="Date" InputLabelProps={{ shrink: true }} value={actionForm.date}
                  onChange={(e) => setActionForm({ ...actionForm, date: e.target.value })} /></Grid>
                <Grid item xs={12}><TextField fullWidth type="time" label="Time" InputLabelProps={{ shrink: true }} value={actionForm.time}
                  onChange={(e) => setActionForm({ ...actionForm, time: e.target.value })} /></Grid>
              </Grid>
              <TextField fullWidth sx={{ mt: 2 }} label="Note to employee (optional)" value={actionForm.note}
                onChange={(e) => setActionForm({ ...actionForm, note: e.target.value })} />
            </>
          )}
          {actionAppt?.action === 'accept' && (
            <Typography variant="body2" color="text.secondary">
              Accepting assigns this request to you. You can then propose a confirmed date and time.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setActionAppt(null)} disabled={busy}>Back</Button>
          <Button variant="contained" color={['reject', 'cancel'].includes(actionAppt?.action) ? 'error' : 'primary'}
            onClick={submitAction} disabled={busy || (['confirm', 'reschedule'].includes(actionAppt?.action) && (!actionForm.date || !actionForm.time))}>
            {busy ? 'Saving…' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Session record dialog */}
      <Dialog open={Boolean(sessionAppt) || Boolean(editSession)} onClose={() => !busy && (setSessionAppt(null), setEditSession(null))} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{editSession ? 'Edit Session Record' : 'Confidential Session Record'}</DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2, fontSize: 12 }}>
            Fields marked sensitive are encrypted at rest. Private notes are visible only to you.
          </Alert>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}><TextField fullWidth type="date" label="Session Date" InputLabelProps={{ shrink: true }} value={sessionForm.sessionDate}
              onChange={(e) => setSessionForm({ ...sessionForm, sessionDate: e.target.value })} /></Grid>
            <Grid item xs={12} sm={6}><TextField fullWidth type="number" label="Duration (min)" value={sessionForm.durationMinutes}
              onChange={(e) => setSessionForm({ ...sessionForm, durationMinutes: Number(e.target.value) })} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} label="Discussion Summary" value={sessionForm.discussionSummary}
              onChange={(e) => setSessionForm({ ...sessionForm, discussionSummary: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} label="Support Provided" value={sessionForm.supportProvided}
              onChange={(e) => setSessionForm({ ...sessionForm, supportProvided: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} label="Suggested Actions" value={sessionForm.suggestedActions}
              onChange={(e) => setSessionForm({ ...sessionForm, suggestedActions: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} label="Private Notes (counsellor only)" value={sessionForm.privateNotes}
              onChange={(e) => setSessionForm({ ...sessionForm, privateNotes: e.target.value })} /></Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Checkbox checked={!!sessionForm.followUpRequired}
                onChange={(e) => setSessionForm({ ...sessionForm, followUpRequired: e.target.checked })} />}
                label="Follow-up required" />
            </Grid>
            <Grid item xs={12} sm={6}><TextField fullWidth type="date" label="Next Appointment" InputLabelProps={{ shrink: true }} value={sessionForm.nextAppointmentDate}
              onChange={(e) => setSessionForm({ ...sessionForm, nextAppointmentDate: e.target.value })} disabled={!sessionForm.followUpRequired} /></Grid>
            <Grid item xs={12}>
              <TextField select fullWidth size="small" label="Status" value={sessionForm.status}
                onChange={(e) => setSessionForm({ ...sessionForm, status: e.target.value })}>
                <MenuItem value="draft">Draft</MenuItem>
                <MenuItem value="finalized">Finalized</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setSessionAppt(null); setEditSession(null); }} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={submitSession} disabled={busy}>Save Record</Button>
        </DialogActions>
      </Dialog>

      {/* Messages dialog */}
      <Dialog open={Boolean(msgAppt)} onClose={() => setMsgAppt(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Messages — {msgAppt?.appointmentId}</DialogTitle>
        <DialogContent dividers sx={{ maxHeight: 400 }}>
          {messages.length === 0 ? <Typography variant="body2" color="text.secondary">No messages yet.</Typography> : messages.map((m) => (
            <Box key={m.id} sx={{ display: 'flex', justifyContent: m.isMine ? 'flex-end' : 'flex-start', mb: 1.5 }}>
              <Box sx={{ maxWidth: '80%', px: 1.5, py: 1, borderRadius: 2, bgcolor: m.isMine ? '#1E6B7B' : '#F4F7FA', color: m.isMine ? '#fff' : '#16202A' }}>
                <Typography variant="body2">{m.content}</Typography>
                <Typography variant="caption" sx={{ opacity: 0.75, display: 'block', mt: 0.5 }}>
                  {m.senderName} · {format(new Date(m.at), 'MMM dd, HH:mm')}{m.isMine ? (m.read ? ' · Read' : ' · Sent') : ''}
                </Typography>
              </Box>
            </Box>
          ))}
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <TextField fullWidth size="small" placeholder="Reply privately…" value={msgText}
            onChange={(e) => setMsgText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMessage()} />
          <IconButton color="primary" onClick={sendMessage} disabled={!msgText.trim()}><Send /></IconButton>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CounsellingManagement;
