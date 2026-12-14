import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Skeleton,
  Alert,
} from '@mui/material';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  LineChart, Line,
} from 'recharts';
import api from '../../services/api';
import { statusLabel } from '../../utils/caseHelpers';

const COLORS = ['#0F2942', '#1E6B7B', '#1D4ED8', '#9A5B13', '#B42318', '#1B6B4A', '#5A6B7C', '#312E81'];

const ChartCard = ({ title, children, height = 280 }) => (
  <Paper sx={{ p: 3, height: '100%' }}>
    <Typography variant="h6" fontWeight={700} sx={{ mb: 2, color: '#0F2942' }}>{title}</Typography>
    <ResponsiveContainer width="100%" height={height}>
      {children}
    </ResponsiveContainer>
  </Paper>
);

const Analytics = () => {
  const [data, setData] = useState(null);
  const [counselling, setCounselling] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setError('');
      const [res, counsellingRes] = await Promise.all([
        api.get('/api/coordinator/analytics'),
        api.get('/api/counselling/coordinator/analytics').catch(() => null),
      ]);
      setData(res.data.data);
      setCounselling(counsellingRes?.data?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={250} height={48} />
        <Grid container spacing={3} sx={{ mt: 1 }}>
          {[0, 1, 2].map((i) => (
            <Grid item xs={12} md={6} key={i}>
              <Skeleton variant="rectangular" height={340} sx={{ borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>;
  }

  const statusData = (data?.byStatus || []).map((d) => ({
    ...d,
    name: statusLabel(d.status),
  }));

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942', mb: 0.5 }}>
        Analytics
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Case distribution and trends across the reporting lifecycle. Counselling Administrator access only.
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <ChartCard title="Cases by Status">
            <BarChart data={statusData} margin={{ top: 10, right: 20, bottom: 40, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DCE4EC" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={70} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" name="Cases" fill="#1E6B7B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>
        </Grid>
        <Grid item xs={12} md={6}>
          <ChartCard title="Reports Over Time">
            <LineChart data={data?.monthlyTrend || []} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DCE4EC" />
              <XAxis dataKey="month" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="reports" name="Reports" stroke="#0F2942" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ChartCard>
        </Grid>
        <Grid item xs={12} md={4}>
          <ChartCard title="By Category" height={300}>
            <PieChart>
              <Pie data={data?.byCategory || []} dataKey="count" nameKey="category" outerRadius={90} label={({ category, count }) => `${category} (${count})`} fontSize={11}>
                {(data?.byCategory || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ChartCard>
        </Grid>
        <Grid item xs={12} md={4}>
          <ChartCard title="By Priority" height={300}>
            <PieChart>
              <Pie data={data?.byPriority || []} dataKey="count" nameKey="priority" outerRadius={90} label={({ priority, count }) => `${priority} (${count})`} fontSize={11}>
                {(data?.byPriority || []).map((_, i) => <Cell key={i} fill={COLORS[(i + 3) % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ChartCard>
        </Grid>
        <Grid item xs={12} md={4}>
          <ChartCard title="Counsellor Workload" height={300}>
            <BarChart data={data?.counsellorWorkload || []} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DCE4EC" />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="cases" name="Cases" fill="#9A5B13" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ChartCard>
        </Grid>
      </Grid>

      {counselling && (
        <Box sx={{ mt: 5 }}>
          <Typography variant="h5" fontWeight={700} sx={{ color: '#0F2942', mb: 0.5 }}>
            Counselling Analytics
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Aggregated counselling statistics only — no session content, messages, or personal details.
          </Typography>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              ['Total Requests', counselling.summary?.totalRequests],
              ['Pending', counselling.summary?.pending],
              ['Completed Sessions', counselling.summary?.completedSessions],
              ['Cancelled', counselling.summary?.cancelled],
              ['Follow-ups Required', counselling.summary?.followUpsRequired],
            ].map(([label, value]) => (
              <Grid item xs={6} sm={4} md={2} key={label}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h5" fontWeight={700} color="#0F2942">{value ?? 0}</Typography>
                  <Typography variant="caption" color="text.secondary">{label}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <ChartCard title="Counselling Requests Over Time">
                <LineChart data={counselling.monthlyTrend || []} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE4EC" />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="requests" name="Requests" stroke="#1E6B7B" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ChartCard>
            </Grid>
            <Grid item xs={12} md={6}>
              <ChartCard title="Counselling Requests by Status">
                <BarChart data={(counselling.byStatus || []).map((d) => ({ name: d.status, count: d.count }))} margin={{ top: 10, right: 20, bottom: 40, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE4EC" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={70} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Requests" fill="#9A5B13" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartCard>
            </Grid>
          </Grid>
        </Box>
      )}
    </Box>
  );
};

export default Analytics;
