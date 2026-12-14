import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  Avatar,
  Skeleton,
  Alert,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemAvatar,
} from '@mui/material';
import {
  Assignment,
  PendingActions,
  CheckCircle,
  SupportAgent,
  VisibilityOff,
  PriorityHigh,
} from '@mui/icons-material';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../../services/api';
import { statusLabel, statusColor, priorityMeta } from '../../utils/caseHelpers';

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ p: 3, height: '100%' }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: 'text.secondary' }}>
      {icon}
      <Typography variant="body2" fontWeight={600}>{label}</Typography>
    </Box>
    <Typography variant="h3" sx={{ color: color || 'primary.main', fontWeight: 700 }}>{value}</Typography>
  </Paper>
);

const CoordinatorDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [caseReports, setCaseReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setError('');
      const [res, reportsRes] = await Promise.all([
        api.get('/api/dashboard/coordinator'),
        api.get('/api/coordinator/case-reports'),
      ]);
      setData(res.data.data);
      setCaseReports(reportsRes.data.data.reports || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={300} height={48} />
        <Grid container spacing={3} sx={{ mt: 1 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Grid item xs={12} sm={6} md={4} key={i}>
              <Skeleton variant="rectangular" height={110} sx={{ borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>;
  }

  const s = data?.summary || {};

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942', mb: 0.5 }}>
        Counselling Administrator Dashboard
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Organization-wide oversight of case flow, counsellor workload, and audit activity.
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard icon={<Assignment />} label="Total Reports" value={s.totalReports ?? 0} />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard icon={<PendingActions />} label="Active Cases" value={s.activeCases ?? 0} color="#9A5B13" />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard icon={<CheckCircle />} label="Closed Cases" value={s.closedCases ?? 0} color="#1B6B4A" />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard icon={<SupportAgent />} label="Counsellors" value={s.counsellors ?? 0} color="#1E6B7B" />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard icon={<VisibilityOff />} label="Anonymous Reports" value={s.anonymousReports ?? 0} color="#2B3A67" />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatCard icon={<PriorityHigh />} label="High / Critical" value={s.highPriority ?? 0} color="#B42318" />
        </Grid>
      </Grid>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={7}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942' }}>
              Cases by Status
            </Typography>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={(data?.byStatus || []).map((d) => ({ ...d, name: statusLabel(d.status) }))}
                margin={{ top: 5, right: 10, bottom: 30, left: -15 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE4EC" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" height={60} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Cases" radius={[4, 4, 0, 0]}>
                  {(data?.byStatus || []).map((d, i) => (
                    <Cell key={i} fill={['#1D4ED8', '#9A5B13', '#1E6B7B', '#B42318', '#1B6B4A', '#5A6B7C'][i % 6]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={5}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942' }}>
              Counsellor Workload
            </Typography>
            <List dense>
              {(data?.counsellorWorkload || []).map((c) => (
                <ListItem key={c.id} disableGutters>
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: '#1E6B7B' }}>{c.name.charAt(0)}</Avatar>
                  </ListItemAvatar>
                  <ListItemText primary={c.name} secondary={`${c.activeCases} active case${c.activeCases === 1 ? '' : 's'}`} />
                  <Chip
                    size="small"
                    label={c.activeCases}
                    color={c.activeCases > 3 ? 'warning' : 'default'}
                    sx={{ fontWeight: 700 }}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
        <Grid item xs={12} md={7}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942' }}>
              Recent Audit Activity
            </Typography>
            <List dense>
              {(data?.recentAudit || []).map((a) => (
                <ListItem key={a.id} disableGutters>
                  <ListItemText
                    primary={a.action}
                    secondary={`${a.actor} · ${format(new Date(a.at), 'MMM dd, yyyy HH:mm')}`}
                  />
                </ListItem>
              ))}
            </List>
            <Typography
              variant="caption" color="text.secondary"
              sx={{ display: 'block', mt: 2, cursor: 'pointer', '&:hover': { color: '#1E6B7B' } }}
              onClick={() => navigate('/dashboard/coordinator/analytics')}
            >
              View full analytics →
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942' }}>
              Submitted Case Reports
            </Typography>
            {caseReports.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No case reports generated yet.
              </Typography>
            ) : (
              <List dense>
                {caseReports.map((r) => (
                  <ListItemButton
                    key={r.id}
                    onClick={() => navigate(`/dashboard/counsellor/cases/${r.caseId}/report/${r.id}`)}
                    sx={{ borderRadius: 1, '&:hover': { bgcolor: '#F4F7FA' } }}
                  >
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: r.status === 'finalized' ? '#1B6B4A' : '#9A5B13' }}>
                        {r.status === 'finalized' ? <CheckCircle /> : <PendingActions />}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={`${r.title || r.caseNumber} — v${r.version}`}
                      secondary={`${r.caseNumber}${r.reportNumber ? ` · ${r.reportNumber}` : ''} · ${r.counsellor}${r.submittedAt ? ` · submitted ${format(new Date(r.submittedAt), 'MMM dd, yyyy')}` : ''}`}
                    />
                    <Chip
                      size="small"
                      label={r.status === 'finalized' ? 'Submitted' : 'Draft'}
                      color={r.status === 'finalized' ? 'success' : 'warning'}
                      sx={{ fontWeight: 700 }}
                    />
                  </ListItemButton>
                ))}
              </List>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default CoordinatorDashboard;
