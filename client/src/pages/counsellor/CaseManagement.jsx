import React, { useState, useEffect, useMemo } from 'react';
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
  CircularProgress,
  Alert,
  TextField,
  MenuItem,
  InputAdornment,
  Skeleton,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
} from '@mui/material';
import { Search, VisibilityOff, Lock, DeleteOutline } from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { statusLabel, statusColor, priorityMeta } from '../../utils/caseHelpers';

const STATUS_FILTERS = ['all', 'submitted', 'under_review', 'investigation_in_progress', 'awaiting_information', 'resolved', 'closed', 'archived'];
const CATEGORIES = ['all', 'harassment', 'discrimination', 'violence', 'theft', 'misconduct', 'other'];
const PRIORITIES = ['all', 'low', 'medium', 'high', 'critical'];

import toast from 'react-hot-toast';

const CaseManagement = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isCoordinator = user?.role === 'coordinator';
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchCases();
  }, []);

  const fetchCases = async () => {
    try {
      setError('');
      const res = await api.get('/api/cases');
      setCases(res.data.data.cases);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load cases');
    } finally {
      setLoading(false);
    }
  };

  const assignees = useMemo(() => {
    const names = [...new Set(cases.map((c) => c.assignedCounsellorName).filter(Boolean))];
    return names;
  }, [cases]);

  const filtered = useMemo(() => {
    return cases.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (priorityFilter !== 'all' && c.priority !== priorityFilter) return false;
      if (assigneeFilter === 'unassigned' && c.assignedCounsellorId) return false;
      if (assigneeFilter !== 'all' && assigneeFilter !== 'unassigned' && c.assignedCounsellorName !== assigneeFilter) return false;
      if (dateFrom && new Date(c.createdAt) < new Date(dateFrom)) return false;
      if (dateTo && new Date(c.createdAt) > new Date(dateTo + 'T23:59:59')) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          c.reportNumber.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cases, search, statusFilter, categoryFilter, priorityFilter, assigneeFilter, dateFrom, dateTo]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/cases/${deleteTarget._id}`);
      setCases((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      toast.success(`Case ${deleteTarget.reportNumber} deleted`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={300} height={48} />
        <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2, mt: 2 }} />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>;
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Lock sx={{ color: '#2B3A67' }} />
        <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942' }}>
          Case Management
        </Typography>
      </Box>
      <Typography variant="body2" color="text.secondary" paragraph>
        Confidential workspace. Anonymous reports are shown without reporter identity.
      </Typography>

      <Paper sx={{ p: 2.5, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search by case number, title, category…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: 300, flexGrow: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>
              ),
            }}
          />
          <TextField select size="small" label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} sx={{ minWidth: 160 }}>
            {STATUS_FILTERS.map((f) => (
              <MenuItem key={f} value={f}>{f === 'all' ? 'All statuses' : statusLabel(f)}</MenuItem>
            ))}
          </TextField>
          <TextField select size="small" label="Category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} sx={{ minWidth: 140 }}>
            {CATEGORIES.map((f) => (
              <MenuItem key={f} value={f}>{f === 'all' ? 'All categories' : f}</MenuItem>
            ))}
          </TextField>
          <TextField select size="small" label="Priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} sx={{ minWidth: 130 }}>
            {PRIORITIES.map((f) => (
              <MenuItem key={f} value={f}>{f === 'all' ? 'All priorities' : f}</MenuItem>
            ))}
          </TextField>
          <TextField select size="small" label="Assignee" value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} sx={{ minWidth: 150 }}>
            <MenuItem value="all">All assignees</MenuItem>
            <MenuItem value="unassigned">Unassigned</MenuItem>
            {assignees.map((a) => (
              <MenuItem key={a} value={a}>{a}</MenuItem>
            ))}
          </TextField>
          <TextField size="small" label="From" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField size="small" label="To" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} InputLabelProps={{ shrink: true }} />
        </Box>
      </Paper>

      <Paper sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Case</TableCell>
                <TableCell>Reporter</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Counsellor</TableCell>
                <TableCell>Updated</TableCell>
                {isCoordinator && <TableCell align="right" />}
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={isCoordinator ? 8 : 7} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary">No cases match the current filters.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((c) => {
                  const pr = priorityMeta(c.priority);
                  return (
                    <TableRow
                      key={c._id}
                      hover
                      sx={{ cursor: 'pointer', '&:hover': { backgroundColor: '#F4F7FA' } }}
                      onClick={() => navigate(`/dashboard/counsellor/cases/${c._id}`)}
                    >
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{c.reportNumber}</Typography>
                        <Typography variant="caption" color="text.secondary">{c.title}</Typography>
                      </TableCell>
                      <TableCell>
                        {c.anonymous ? (
                          <Chip
                            size="small"
                            icon={<VisibilityOff sx={{ fontSize: 14 }} />}
                            label="Anonymous"
                            sx={{ bgcolor: '#E8EEFF', color: '#2B3A67', fontWeight: 600 }}
                          />
                        ) : (
                          <Typography variant="body2">{c.reporterName}</Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ textTransform: 'capitalize' }}>{c.category}</TableCell>
                      <TableCell><Chip size="small" label={statusLabel(c.status)} color={statusColor(c.status)} /></TableCell>
                      <TableCell><Chip size="small" label={pr.label} color={pr.color} variant={c.priority === 'critical' ? 'filled' : 'outlined'} /></TableCell>
                      <TableCell>
                        {c.assignedCounsellorName || <Typography variant="caption" color="text.secondary">Unassigned</Typography>}
                      </TableCell>
                      <TableCell>{format(new Date(c.updatedAt), 'MMM dd, yyyy')}</TableCell>
                      {isCoordinator && (
                        <TableCell align="right">
                          <Tooltip title="Delete case">
                            <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); setDeleteTarget(c); }}>
                              <DeleteOutline fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Delete confirmation (coordinator only) */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Case?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This will permanently delete <strong>{deleteTarget?.reportNumber}</strong> —
            "{deleteTarget?.title}" — including its messages, notes and timeline.
            This action is recorded in the audit log.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete Case'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CaseManagement;
