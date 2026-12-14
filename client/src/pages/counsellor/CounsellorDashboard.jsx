import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  Button,
  Skeleton,
} from '@mui/material';
import {
  Assignment,
  PendingActions,
  MarkEmailRead,
  CheckCircle,
  VisibilityOff,
  ArrowForward,
} from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import { statusLabel, statusColor, priorityMeta, isTerminalStatus } from '../../utils/caseHelpers';

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ p: 3, height: '100%' }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: 'text.secondary' }}>
      {icon}
      <Typography variant="body2" fontWeight={600}>
        {label}
      </Typography>
    </Box>
    <Typography variant="h3" sx={{ color: color || 'primary.main', fontWeight: 700 }}>
      {value}
    </Typography>
  </Paper>
);

const CounsellorDashboard = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [recentCases, setRecentCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setError('');
      const res = await api.get('/api/dashboard/counsellor');
      setSummary(res.data.data.summary);
      setRecentCases(res.data.data.recentCases);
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
          {[0, 1, 2, 3].map((i) => (
            <Grid item xs={12} sm={6} md={3} key={i}>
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

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942' }}>
            Counsellor Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Confidential case workspace — visible only to you and the Counselling Administrator.
          </Typography>
        </Box>
        <Button variant="contained" endIcon={<ArrowForward />} onClick={() => navigate('/dashboard/counsellor/cases')}>
          Open Case Management
        </Button>
      </Box>

      <Grid container spacing={3} sx={{ mt: 1, mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard icon={<Assignment />} label="Assigned Cases" value={summary?.assignedCases ?? 0} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard icon={<PendingActions />} label="Pending Review" value={summary?.pendingReview ?? 0} color="#9A5B13" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard icon={<MarkEmailRead />} label="Unread Messages" value={summary?.unreadMessages ?? 0} color="#1D4ED8" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard icon={<CheckCircle />} label="Resolved Cases" value={summary?.resolvedThisMonth ?? 0} color="#1B6B4A" />
        </Grid>
      </Grid>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942' }}>
          My Active Cases
        </Typography>
        {recentCases.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No cases assigned yet. New reports awaiting triage appear in Case Management.
          </Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Case</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Updated</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recentCases.map((c) => {
                  const pr = priorityMeta(c.priority);
                  return (
                    <TableRow
                      key={c._id}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/dashboard/counsellor/cases/${c._id}`)}
                    >
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {c.anonymous && <VisibilityOff fontSize="small" sx={{ color: '#2B3A67' }} />}
                          <Box>
                            <Typography variant="body2" fontWeight={600}>{c.reportNumber}</Typography>
                            <Typography variant="caption" color="text.secondary">{c.title}</Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ textTransform: 'capitalize' }}>{c.category}</TableCell>
                      <TableCell><Chip size="small" label={statusLabel(c.status)} color={statusColor(c.status)} /></TableCell>
                      <TableCell><Chip size="small" label={pr.label} color={pr.color} variant={c.priority === 'critical' ? 'filled' : 'outlined'} /></TableCell>
                      <TableCell>{format(new Date(c.updatedAt), 'MMM dd, yyyy')}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  );
};

export default CounsellorDashboard;
