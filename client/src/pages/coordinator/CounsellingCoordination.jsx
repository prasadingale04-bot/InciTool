import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Chip, Button, TextField, MenuItem,
  CircularProgress, Alert, List, ListItem, ListItemText, ListItemAvatar,
  Avatar, IconButton, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import { PendingActions, Event, CheckCircle, Cancel, PersonAdd, VisibilityOff } from '@mui/icons-material';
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

const STATUS_META = {
  pending: { label: 'Awaiting Assignment', color: 'warning' },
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

const CounsellingCoordination = () => {
  const [appointments, setAppointments] = useState([]);
  const [counsellors, setCounsellors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assignFor, setAssignFor] = useState(null); // appointment awaiting assignment
  const [selectedCounsellor, setSelectedCounsellor] = useState('');
  const [busy, setBusy] = useState(false);
  const [viewAppt, setViewAppt] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      const [a, c] = await Promise.all([
        api.get('/api/counselling/coordinator/appointments'),
        api.get('/api/counselling/counsellors'),
      ]);
      setAppointments(a.data.data.appointments || []);
      setCounsellors(c.data.data.counsellors || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load counselling requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const unassigned = appointments.filter((a) => a.status === 'pending' && !a.counsellor);
  const assigned = appointments.filter((a) => a.counsellor || a.status !== 'pending');
  const upcoming = appointments.filter((a) => ['accepted', 'rescheduled', 'confirmed'].includes(a.status));
  const completed = appointments.filter((a) => a.status === 'completed');
  const cancelled = appointments.filter((a) => ['cancelled', 'rejected'].includes(a.status));

  const openAssign = (appt) => {
    setAssignFor(appt);
    // Pre-select the employee's preferred counsellor if set
    setSelectedCounsellor(appt.preferredCounsellor?.id || '');
  };

  const handleAssign = async () => {
    if (!selectedCounsellor) {
      toast.error('Please select a counsellor');
      return;
    }
    setBusy(true);
    try {
      const counsellor = counsellors.find((c) => c._id === selectedCounsellor);
      await api.post(`/api/counselling/counsellor/appointments/${assignFor._id}/assign`, {
        counsellorId: selectedCounsellor,
      });
      toast.success(`Assigned to ${counsellor?.name || 'counsellor'}`);
      setAssignFor(null);
      setSelectedCounsellor('');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign');
    } finally {
      setBusy(false);
    }
  };

  const when = (a) => a.scheduledDate
    ? `${format(new Date(a.scheduledDate), 'EEE, MMM dd, yyyy')} · ${a.scheduledTime}`
    : `Prefers ${a.preferredDate ? format(new Date(a.preferredDate), 'EEE, MMM dd, yyyy') : '—'} · ${a.preferredTime || '—'}`;

  if (loading) return <Box sx={{ p: 3 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942', mb: 0.5 }}>
        Counselling Coordination
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Assign counsellors to confidential counselling requests and monitor appointment flow.
        Request content and session details remain private.
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard icon={<PendingActions />} label="Awaiting Assignment" value={unassigned.length} color="#9A5B13" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<Event />} label="Upcoming" value={upcoming.length} /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<CheckCircle />} label="Completed" value={completed.length} color="#1B6B4A" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<Cancel />} label="Cancelled" value={cancelled.length} color="#B42318" /></Grid>
      </Grid>

      <Paper sx={{ mb: 3 }}>
        <Box sx={{ p: 2.5, borderBottom: '1px solid #DCE4EC', display: 'flex', alignItems: 'center', gap: 1 }}>
          <PersonAdd color="primary" />
          <Typography variant="h6" fontWeight={700} color="#0F2942">
            Requests Awaiting Assignment ({unassigned.length})
          </Typography>
        </Box>
        {unassigned.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ p: 3 }}>No requests waiting for assignment.</Typography>
        ) : (
          <List disablePadding>
            {unassigned.map((a) => (
              <ListItem key={a._id} divider
                secondaryAction={
                  <Button size="small" variant="contained" startIcon={<PersonAdd />} onClick={() => openAssign(a)}>
                    Assign Counsellor
                  </Button>
                }
              >
                <ListItemAvatar><Avatar sx={{ bgcolor: '#9A5B13' }}>{catLabel(a.category)[0]}</Avatar></ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="body2" fontWeight={700}>{catLabel(a.category)}</Typography>
                      <Chip size="small" variant="outlined" label={modeLabel(a.mode)} />
                      {a.followUpRequired && <Chip size="small" color="secondary" label="Follow-up" />}
                    </Box>
                  }
                  secondary={
                    `${a.appointmentId} · ${a.employee?.name || 'Employee'} · ${when(a)}` +
                    (a.preferredCounsellor ? ` · Prefers ${a.preferredCounsellor.name}` : '')
                  }
                />
              </ListItem>
            ))}
          </List>
        )}
      </Paper>

      <Paper>
        <Box sx={{ p: 2.5, borderBottom: '1px solid #DCE4EC', display: 'flex', alignItems: 'center', gap: 1 }}>
          <VisibilityOff color="primary" />
          <Typography variant="h6" fontWeight={700} color="#0F2942">
            All Counselling Requests ({assigned.length})
          </Typography>
        </Box>
        {assigned.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ p: 3 }}>No counselling requests yet.</Typography>
        ) : (
          <List disablePadding>
            {assigned.map((a) => {
              const meta = statusMeta(a.status);
              return (
                <ListItem key={a._id} divider
                  secondaryAction={
                    a.status === 'pending' && !a.counsellor ? (
                      <Button size="small" variant="contained" startIcon={<PersonAdd />} onClick={() => openAssign(a)}>
                        Assign
                      </Button>
                    ) : null
                  }
                >
                  <ListItemAvatar><Avatar sx={{ bgcolor: '#1E6B7B' }}>{catLabel(a.category)[0]}</Avatar></ListItemAvatar>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography variant="body2" fontWeight={700}>{catLabel(a.category)}</Typography>
                        <Chip size="small" label={meta.label} color={meta.color} />
                        <Chip size="small" variant="outlined" label={modeLabel(a.mode)} />
                      </Box>
                    }
                    secondary={`${a.appointmentId} · ${a.employee?.name || 'Employee'} · ${when(a)} · ${a.counsellor?.name || 'Unassigned'}`}
                  />
                </ListItem>
              );
            })}
          </List>
        )}
      </Paper>

      {/* Assign dialog */}
      <Dialog open={Boolean(assignFor)} onClose={() => !busy && setAssignFor(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Assign Counsellor</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {assignFor?.appointmentId} — {catLabel(assignFor?.category)} · {assignFor?.employee?.name}
            {assignFor?.preferredDate && ` · Preferred ${format(new Date(assignFor.preferredDate), 'MMM dd')} ${assignFor.preferredTime}`}
          </Typography>
          <TextField select fullWidth label="Counsellor" value={selectedCounsellor}
            onChange={(e) => setSelectedCounsellor(e.target.value)}>
            {counsellors.map((c) => (
              <MenuItem key={c._id} value={c._id}>
                {c.name}{assignFor?.preferredCounsellor?.id === c._id ? ' (preferred)' : ''}
              </MenuItem>
            ))}
          </TextField>
          <Alert severity="info" sx={{ mt: 2, fontSize: 12 }}>
            The counsellor will be notified and can accept, propose a time, or decline the request.
            Session content and private notes remain hidden from you.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignFor(null)} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={handleAssign} disabled={busy || !selectedCounsellor}>
            {busy ? 'Assigning…' : 'Assign'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CounsellingCoordination;
