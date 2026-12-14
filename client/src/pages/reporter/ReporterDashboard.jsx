import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  CircularProgress,
  Button,
  Chip,
  Skeleton,
  Alert,
} from '@mui/material';
import { Add, ListAlt, Notifications, Send } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { statusLabel } from '../../utils/caseHelpers';

const ReporterDashboard = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState({
    totalReports: 0,
    activeCases: 0,
    unreadMessages: 0,
    unreadNotifications: 0,
  });
  const [recentReports, setRecentReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/api/dashboard/reporter');
      setSummary(response.data.data.summary);
      setRecentReports(response.data.data.recentReports);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Reporter Dashboard
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Welcome to your incident reporting dashboard
      </Typography>

      {/* Quick actions */}
      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 3 }}>
        <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/dashboard/reporter/submit-report')}>
          New Report
        </Button>
        <Button variant="outlined" startIcon={<ListAlt />} onClick={() => navigate('/dashboard/reporter/my-reports')}>
          My Reports
        </Button>
        <Button variant="outlined" startIcon={<Notifications />} onClick={() => navigate('/dashboard/notifications')}>
          Notifications
        </Button>
      </Box>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" color="text.secondary">
              Submitted Reports
            </Typography>
            <Typography variant="h3" color="primary">
              {summary.totalReports}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" color="text.secondary">
              Active Cases
            </Typography>
            <Typography variant="h3" color="warning.main">
              {summary.activeCases}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" color="text.secondary">
              Unread Messages
            </Typography>
            <Typography variant="h3" color="info.main">
              {summary.unreadMessages}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" color="text.secondary">
              Unread Notifications
            </Typography>
            <Typography variant="h3" color="error.main">
              {summary.unreadNotifications}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Status overview */}
      {recentReports.length > 0 && (
        <Paper sx={{ p: 2.5, mb: 3, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="body2" fontWeight={700} sx={{ mr: 1, color: '#0F2942' }}>Status overview:</Typography>
          {[...new Set(recentReports.map((r) => r.status))].map((st) => (
            <Chip key={st} size="small" label={`${statusLabel(st)} (${recentReports.filter((r) => r.status === st).length})`} variant="outlined" />
          ))}
        </Paper>
      )}

      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Recent Reports
        </Typography>
        {recentReports.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No reports submitted yet
          </Typography>
        ) : (
          recentReports.map((report) => (
            <Box
              key={report._id}
              sx={{
                p: 2,
                borderBottom: '1px solid #e0e0e0',
                '&:last-child': { borderBottom: 'none' },
              }}
            >
              <Typography variant="body1" fontWeight="medium">
                {report.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {report.reportNumber} • {new Date(report.createdAt).toLocaleDateString()}
              </Typography>
            </Box>
          ))
        )}
      </Paper>
    </Box>
  );
};

export default ReporterDashboard;
