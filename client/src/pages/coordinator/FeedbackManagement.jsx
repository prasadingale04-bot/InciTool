import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Chip, Button, TextField, MenuItem,
  CircularProgress, Alert, Tabs, Tab, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Dialog, DialogTitle, DialogContent,
  DialogActions, Avatar, IconButton, Tooltip, FormControlLabel, Switch,
} from '@mui/material';
import {
  Feedback as FeedbackIcon, Search, Visibility, DeleteOutline, Add,
} from '@mui/icons-material';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';
import { format } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';

const CATEGORIES = [
  ['workplace_environment', 'Workplace Environment'], ['management_leadership', 'Management & Leadership'],
  ['employee_experience', 'Employee Experience'], ['work_culture', 'Work Culture'],
  ['team_collaboration', 'Team Collaboration'], ['communication', 'Communication'],
  ['hr_policies', 'HR Policies'], ['training_development', 'Training & Development'],
  ['facilities_infrastructure', 'Facilities & Infrastructure'], ['employee_benefits', 'Employee Benefits'],
  ['work_life_balance', 'Work-Life Balance'], ['process_improvement', 'Process Improvement'],
  ['other', 'Other'],
];
const catLabel = (c) => CATEGORIES.find(([v]) => v === c)?.[1] || c;

const STATUS_META = {
  received: { label: 'Received', color: 'info' },
  under_review: { label: 'Under Review', color: 'warning' },
  action_required: { label: 'Action Required', color: 'secondary' },
  action_taken: { label: 'Action Taken', color: 'primary' },
  completed: { label: 'Completed', color: 'success' },
};
const statusMeta = (s) => STATUS_META[s] || { label: s, color: 'default' };
const COLORS = ['#0F2942', '#1E6B7B', '#9A5B13', '#1B6B4A', '#B42318', '#5A6B7C', '#312E81'];

const ChartCard = ({ title, children, height = 280 }) => (
  <Paper sx={{ p: 3, height: '100%' }}>
    <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942' }}>{title}</Typography>
    <ResponsiveContainer width="100%" height={height}>{children}</ResponsiveContainer>
  </Paper>
);

const StatCard = ({ label, value, color }) => (
  <Paper sx={{ p: 2.5, textAlign: 'center' }}>
    <Typography variant="h5" fontWeight={700} sx={{ color: color || '#0F2942' }}>{value ?? 0}</Typography>
    <Typography variant="caption" color="text.secondary">{label}</Typography>
  </Paper>
);

const FeedbackManagement = () => {
  const [tab, setTab] = useState(0);
  const [items, setItems] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({ status: '', category: '', department: '', q: '' });
  const [detail, setDetail] = useState(null);
  const [actionForm, setActionForm] = useState({ status: '', internalRemark: '', responseMessage: '', actionTaken: '' });
  const [busy, setBusy] = useState(false);

  const fetchList = useCallback(async () => {
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const res = await api.get('/api/feedback/admin/all', { params });
      setItems(res.data.data.feedback || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load feedback');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await api.get('/api/feedback/admin/analytics');
      setAnalytics(res.data.data);
    } catch { /* non-fatal */ }
  }, []);

  useEffect(() => { fetchList(); }, [fetchList]);
  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  const departments = [...new Set(items.map((i) => i.department).filter(Boolean))].sort();

  const openDetail = async (item) => {
    try {
      const res = await api.get(`/api/feedback/admin/${item._id}`);
      const fb = res.data.data.feedback;
      setDetail(fb);
      setActionForm({ status: fb.status, internalRemark: '', responseMessage: '', actionTaken: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load');
    }
  };

  const submitAction = async () => {
    setBusy(true);
    try {
      const payload = {};
      if (actionForm.status && actionForm.status !== detail.status) payload.status = actionForm.status;
      if (actionForm.internalRemark.trim()) payload.internalRemark = actionForm.internalRemark.trim();
      if (actionForm.responseMessage.trim()) {
        payload.responseMessage = actionForm.responseMessage.trim();
        payload.actionTaken = actionForm.actionTaken.trim();
      }
      if (Object.keys(payload).length === 0) { setBusy(false); return; }
      const res = await api.patch(`/api/feedback/admin/${detail._id}`, payload);
      setDetail(res.data.data.feedback);
      setActionForm({ status: res.data.data.feedback.status, internalRemark: '', responseMessage: '', actionTaken: '' });
      toast.success('Feedback updated');
      fetchList();
      fetchAnalytics();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally {
      setBusy(false);
    }
  };

  const deleteFeedback = async (item) => {
    if (!window.confirm(`Delete feedback ${item.feedbackId}? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/feedback/admin/${item._id}`);
      toast.success('Feedback deleted');
      fetchList();
      fetchAnalytics();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  if (loading) return <Box sx={{ p: 3 }}><CircularProgress /></Box>;

  const s = analytics?.summary || {};

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
        <FeedbackIcon sx={{ color: '#1E6B7B' }} />
        <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942' }}>Feedback Management</Typography>
      </Box>
      <Typography variant="body2" color="text.secondary" paragraph>
        Review employee feedback, respond to submissions, and track actions taken.
        Anonymous identities are never exposed here.
      </Typography>

      <Paper sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ px: 2, borderBottom: '1px solid #DCE4EC' }}>
          <Tab label={`All Feedback (${items.length})`} />
          <Tab label="Analytics" />
        </Tabs>
        <Box sx={{ p: 3 }}>
          {tab === 0 && (
            <>
              {/* Filters */}
              <Box sx={{ display: 'flex', gap: 1.5, mb: 3, flexWrap: 'wrap' }}>
                <TextField size="small" placeholder="Search ID or title…" value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  InputProps={{ startAdornment: <Search fontSize="small" sx={{ mr: 0.5, color: 'text.secondary' }} /> }}
                  sx={{ minWidth: 220 }} />
                <TextField select size="small" label="Status" value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })} sx={{ minWidth: 160 }}>
                  <MenuItem value="">All</MenuItem>
                  {Object.entries(STATUS_META).map(([v, m]) => <MenuItem key={v} value={v}>{m.label}</MenuItem>)}
                </TextField>
                <TextField select size="small" label="Category" value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })} sx={{ minWidth: 200 }}>
                  <MenuItem value="">All</MenuItem>
                  {CATEGORIES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                </TextField>
                <TextField select size="small" label="Department" value={filters.department}
                  onChange={(e) => setFilters({ ...filters, department: e.target.value })} sx={{ minWidth: 180 }}>
                  <MenuItem value="">All</MenuItem>
                  {departments.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                </TextField>
                {(filters.status || filters.category || filters.department || filters.q) && (
                  <Button size="small" onClick={() => setFilters({ status: '', category: '', department: '', q: '' })}>Clear</Button>
                )}
              </Box>

              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>ID</TableCell>
                      <TableCell>Title</TableCell>
                      <TableCell>Category</TableCell>
                      <TableCell>Department</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {items.length === 0 ? (
                      <TableRow><TableCell colSpan={8} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                        No feedback found.
                      </TableCell></TableRow>
                    ) : items.map((i) => (
                      <TableRow key={i._id} hover>
                        <TableCell sx={{ fontFamily: 'monospace', fontSize: 12 }}>{i.feedbackId}</TableCell>
                        <TableCell sx={{ maxWidth: 220 }}>
                          <Typography variant="body2" fontWeight={600} noWrap>{i.title}</Typography>
                        </TableCell>
                        <TableCell><Chip size="small" variant="outlined" label={catLabel(i.category)} /></TableCell>
                        <TableCell>{i.department || '—'}</TableCell>
                        <TableCell>
                          <Chip size="small" label={i.submissionType === 'anonymous' ? 'Anonymous' : 'Identified'}
                            color={i.submissionType === 'anonymous' ? 'default' : 'info'} variant="outlined" />
                        </TableCell>
                        <TableCell>{format(new Date(i.createdAt), 'MMM dd, yyyy')}</TableCell>
                        <TableCell><Chip size="small" label={statusMeta(i.status).label} color={statusMeta(i.status).color} /></TableCell>
                        <TableCell align="right">
                          <Tooltip title="View & respond"><IconButton size="small" onClick={() => openDetail(i)}><Visibility fontSize="small" /></IconButton></Tooltip>
                          <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => deleteFeedback(i)}><DeleteOutline fontSize="small" /></IconButton></Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}

          {tab === 1 && analytics && (
            <>
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6} sm={3}><StatCard label="Total Feedback" value={s.total} /></Grid>
                <Grid item xs={6} sm={3}><StatCard label="Identified" value={s.identified} color="#1E6B7B" /></Grid>
                <Grid item xs={6} sm={3}><StatCard label="Anonymous" value={s.anonymous} color="#5A6B7C" /></Grid>
                <Grid item xs={6} sm={3}><StatCard label="Under Review" value={s.underReview} color="#9A5B13" /></Grid>
                <Grid item xs={6} sm={3}><StatCard label="Completed" value={s.completed} color="#1B6B4A" /></Grid>
              </Grid>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <ChartCard title="Feedback Over Time">
                    <LineChart data={analytics.monthlyTrend || []} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE4EC" />
                      <XAxis dataKey="month" />
                      <YAxis allowDecimals={false} />
                      <RTooltip />
                      <Line type="monotone" dataKey="count" name="Feedback" stroke="#1E6B7B" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                  </ChartCard>
                </Grid>
                <Grid item xs={12} md={6}>
                  <ChartCard title="By Category">
                    <BarChart data={(analytics.byCategory || []).map((c) => ({ name: catLabel(c.category), count: c.count }))} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE4EC" />
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 10 }} />
                      <RTooltip />
                      <Bar dataKey="count" name="Feedback" fill="#0F2942" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ChartCard>
                </Grid>
                <Grid item xs={12} md={6}>
                  <ChartCard title="By Status">
                    <PieChart>
                      <Pie data={(analytics.byStatus || []).map((x) => ({ name: statusMeta(x.status).label, value: x.count }))}
                        dataKey="value" nameKey="name" outerRadius={90} fontSize={11} label={({ name, value }) => `${name} (${value})`}>
                        {(analytics.byStatus || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <RTooltip />
                      <Legend />
                    </PieChart>
                  </ChartCard>
                </Grid>
                <Grid item xs={12} md={6}>
                  <ChartCard title="By Department">
                    <BarChart data={analytics.byDepartment || []} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE4EC" />
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis type="category" dataKey="department" width={110} tick={{ fontSize: 10 }} />
                      <RTooltip />
                      <Bar dataKey="count" name="Feedback" fill="#9A5B13" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ChartCard>
                </Grid>
                <Grid item xs={12}>
                  <ChartCard title="Most Discussed Areas" height={220}>
                    {(analytics.topAreas || []).length === 0 ? (
                      <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 8 }}>No related areas recorded yet.</Typography>
                    ) : (
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center', pt: 4 }}>
                        {analytics.topAreas.map((a) => (
                          <Chip key={a.area} label={`${a.area} (${a.count})`} color="primary" variant="outlined" />
                        ))}
                      </Box>
                    )}
                  </ChartCard>
                </Grid>
              </Grid>
            </>
          )}
        </Box>
      </Paper>

      {/* Detail & action dialog */}
      <Dialog open={Boolean(detail)} onClose={() => !busy && setDetail(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {detail?.feedbackId} — {detail?.title}
        </DialogTitle>
        <DialogContent dividers>
          {detail && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={7}>
                <Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
                  <Chip size="small" label={statusMeta(detail.status).label} color={statusMeta(detail.status).color} />
                  <Chip size="small" variant="outlined" label={catLabel(detail.category)} />
                  <Chip size="small" label={detail.submissionType === 'anonymous' ? 'Anonymous' : `Identified: ${detail.submitter?.name || 'Unknown'}`} color={detail.submissionType === 'anonymous' ? 'default' : 'info'} variant="outlined" />
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  Submitted {format(new Date(detail.createdAt), 'MMM dd, yyyy HH:mm')}
                  {detail.department ? ` · ${detail.department}` : ''}
                  {detail.relatedArea ? ` · ${detail.relatedArea}` : ''}
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>{detail.description}</Typography>
                {detail.attachments?.length > 0 && (
                  <Typography variant="caption" color="text.secondary">Attachments: {detail.attachments.map((a) => a.name).join(', ')}</Typography>
                )}

                {detail.responses?.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Employee-visible Responses</Typography>
                    {detail.responses.map((r, idx) => (
                      <Alert key={idx} severity="success" sx={{ mb: 1, fontSize: 13 }}>
                        <strong>{r.message}</strong>
                        {r.actionTaken && <Typography variant="caption" display="block">Action: {r.actionTaken}</Typography>}
                        <Typography variant="caption" display="block" color="text.secondary">
                          {r.respondedBy} · {format(new Date(r.respondedAt), 'MMM dd, yyyy')}
                        </Typography>
                      </Alert>
                    ))}
                  </Box>
                )}
              </Grid>

              <Grid item xs={12} md={5}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Take Action</Typography>
                <TextField select fullWidth size="small" label="Status" value={actionForm.status} sx={{ mb: 1.5 }}
                  onChange={(e) => setActionForm({ ...actionForm, status: e.target.value })}>
                  {Object.entries(STATUS_META).map(([v, m]) => <MenuItem key={v} value={v}>{m.label}</MenuItem>)}
                </TextField>
                <TextField fullWidth multiline minRows={2} size="small" label="Response to employee (visible)" sx={{ mb: 1.5 }}
                  value={actionForm.responseMessage} onChange={(e) => setActionForm({ ...actionForm, responseMessage: e.target.value })}
                  helperText={detail.submissionType === 'anonymous' ? 'Anonymous feedback cannot be notified directly.' : 'Employee will be notified in-app and by email.'} />
                <TextField fullWidth size="small" label="Action taken" sx={{ mb: 1.5 }}
                  value={actionForm.actionTaken} onChange={(e) => setActionForm({ ...actionForm, actionTaken: e.target.value })} />
                <TextField fullWidth multiline minRows={2} size="small" label="Internal remark (never shown to employee)" sx={{ mb: 2 }}
                  value={actionForm.internalRemark} onChange={(e) => setActionForm({ ...actionForm, internalRemark: e.target.value })} />
                <Button variant="contained" fullWidth onClick={submitAction} disabled={busy} startIcon={<Add />}>
                  {busy ? 'Saving…' : 'Save Changes'}
                </Button>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setDetail(null)} disabled={busy}>Close</Button></DialogActions>
      </Dialog>
    </Box>
  );
};

export default FeedbackManagement;
