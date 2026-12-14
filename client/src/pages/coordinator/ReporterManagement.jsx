import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  Skeleton,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Divider,
} from '@mui/material';
import { DeleteOutline, Close, Description, ChevronRight } from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { statusLabel, statusColor, priorityMeta } from '../../utils/caseHelpers';

const ReporterManagement = () => {
  const navigate = useNavigate();
  const [reporters, setReporters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportsDrawer, setReportsDrawer] = useState({ open: false, reporter: null, reports: [], loading: false });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchReporters();
  }, []);

  const fetchReporters = async () => {
    try {
      setError('');
      const res = await api.get('/api/coordinator/reporters');
      setReporters(res.data.data.reporters);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reporters');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/coordinator/reporters/${deleteTarget.id}`);
      toast.success(`${deleteTarget.name} has been deleted`);
      setDeleteTarget(null);
      await fetchReporters();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const viewReports = async (r) => {
    setReportsDrawer({ open: true, reporter: r, reports: [], loading: true });
    try {
      const res = await api.get(`/api/coordinator/reporters/${r.id}/reports`);
      setReportsDrawer((d) => ({ ...d, reports: res.data.data.reports, loading: false }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load reports');
      setReportsDrawer((d) => ({ ...d, loading: false }));
    }
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={300} height={48} />
        <Skeleton variant="rectangular" height={380} sx={{ borderRadius: 2, mt: 2 }} />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>;
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942', mb: 0.5 }}>
        Reporter Management
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Registered reporters, their submission activity, and account access. Anonymous reports are not linked to any account and do not appear here.
      </Typography>

      <Paper sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Reporter</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Total Reports</TableCell>
                <TableCell>Active</TableCell>
                <TableCell>Last Report</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {reporters.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary">No registered reporters yet.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                reporters.map((r) => (
                  <TableRow key={r.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{r.name}</Typography>
                    </TableCell>
                    <TableCell>{r.email}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={r.status === 'active' ? 'Active' : 'Deactivated'}
                        color={r.status === 'active' ? 'success' : 'default'}
                        variant={r.status === 'active' ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell>{r.totalReports}</TableCell>
                    <TableCell>
                      <Chip size="small" label={r.activeReports} color={r.activeReports > 0 ? 'info' : 'default'} variant="outlined" />
                    </TableCell>
                    <TableCell>{r.lastReportAt ? format(new Date(r.lastReportAt), 'MMM dd, yyyy') : '—'}</TableCell>
                    <TableCell>{r.createdAt ? format(new Date(r.createdAt), 'MMM dd, yyyy') : '—'}</TableCell>
                    <TableCell align="right">
                      <Tooltip title="View reports">
                        <IconButton size="small" onClick={() => viewReports(r)}>
                          <Description fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete reporter">
                        <IconButton size="small" color="error" onClick={() => setDeleteTarget(r)}>
                          <DeleteOutline fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Alert severity="info" sx={{ mt: 2 }}>
        Deleting a reporter removes their login account. Their submitted reports and case
        history are preserved for the investigation record.
      </Alert>

      {/* Delete confirmation */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Reporter?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This will permanently remove <strong>{deleteTarget?.name}</strong> ({deleteTarget?.email})
            from the system. Their {deleteTarget?.totalReports ?? 0} submitted report(s) remain in
            the case record. This action is recorded in the audit log.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reporter reports drawer */}
      <Drawer anchor="right" open={reportsDrawer.open} onClose={() => setReportsDrawer({ open: false, reporter: null, reports: [], loading: false })}>
        <Box sx={{ width: { xs: '100vw', sm: 440 }, p: 3, bgcolor: '#F4F7FA', height: '100%' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Box>
              <Typography variant="h6" fontWeight={700} sx={{ color: '#0F2942' }}>
                {reportsDrawer.reporter?.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">{reportsDrawer.reporter?.email}</Typography>
            </Box>
            <IconButton onClick={() => setReportsDrawer({ open: false, reporter: null, reports: [], loading: false })}>
              <Close />
            </IconButton>
          </Box>
          <Divider sx={{ mb: 2 }} />
          {reportsDrawer.loading ? (
            <Box><Skeleton variant="rectangular" height={200} sx={{ borderRadius: 2 }} /></Box>
          ) : reportsDrawer.reports.length === 0 ? (
            <Typography variant="body2" color="text.secondary">This reporter has no submissions.</Typography>
          ) : (
            <List disablePadding>
              {reportsDrawer.reports.map((c) => (
                <ListItemButton
                  key={c._id}
                  onClick={() => navigate(`/dashboard/counsellor/cases/${c._id}`)}
                  sx={{ border: '1px solid #DCE4EC', borderRadius: 2, mb: 1, bgcolor: '#fff' }}
                >
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" fontWeight={600}>{c.reportNumber}</Typography>
                        <Chip size="small" label={statusLabel(c.status)} color={statusColor(c.status)} sx={{ height: 20, fontSize: '0.7rem' }} />
                      </Box>
                    }
                    secondary={
                      <>
                        <Typography variant="body2" color="text.secondary" noWrap>{c.title}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {c.category} · {priorityMeta(c.priority).label} · {format(new Date(c.createdAt), 'MMM dd, yyyy')}
                        </Typography>
                      </>
                    }
                  />
                  <ChevronRight fontSize="small" sx={{ color: '#5A6B7C' }} />
                </ListItemButton>
              ))}
            </List>
          )}
        </Box>
      </Drawer>
    </Box>
  );
};

export default ReporterManagement;
