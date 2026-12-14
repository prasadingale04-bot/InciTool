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
  CircularProgress,
  Alert,
  MenuItem,
  TextField,
  Skeleton,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
} from '@mui/material';
import { VisibilityOff, SwapHoriz, DeleteOutline } from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { statusLabel, statusColor, priorityMeta } from '../../utils/caseHelpers';

const CaseCoordination = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [cases, setCases] = useState([]);
  const [counsellors, setCounsellors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [assignments, setAssignments] = useState({});
  const [saving, setSaving] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setError('');
      const [casesRes, counsellorsRes] = await Promise.all([
        api.get('/api/cases'),
        // Mock endpoint: list counsellors derived from known seed; fall back gracefully
        api.get('/api/coordinator/counsellors').catch(() => ({ data: { data: { counsellors: [] } } })),
      ]);
      setCases(casesRes.data.data.cases);
      const list = counsellorsRes?.data?.data?.counsellors || [];
      setCounsellors(list);
      const init = {};
      casesRes.data.data.cases.forEach((c) => {
        init[c._id] = c.assignedCounsellorId || '';
      });
      setAssignments(init);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load coordination data');
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (caseId) => {
    const counsellorId = assignments[caseId];
    if (!counsellorId) {
      toast.error('Select a counsellor first');
      return;
    }
    setSaving(caseId);
    try {
      const res = await api.patch(`/api/cases/${caseId}/assign`, { counsellorId });
      setCases((prev) => prev.map((c) => (c._id === caseId ? res.data.data.case : c)));
      toast.success(`Case ${res.data.data.case.reportNumber} assigned`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed');
    } finally {
      setSaving(null);
    }
  };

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
        <Skeleton variant="text" width={350} height={48} />
        <Skeleton variant="rectangular" height={420} sx={{ borderRadius: 2, mt: 2 }} />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>;
  }

  const unassigned = cases.filter((c) => !c.assignedCounsellorId);

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942', mb: 0.5 }}>
        Case Coordination
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Assign reports to Confidential Counsellors and monitor distribution of workload.
        {unassigned.length > 0 && ` ${unassigned.length} case(s) are currently unassigned.`}
      </Typography>

      <Paper sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Case</TableCell>
                <TableCell>Reporter</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Assign Counsellor</TableCell>
                <TableCell>Current Assignee</TableCell>
                <TableCell />
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {cases.map((c) => {
                const pr = priorityMeta(c.priority);
                return (
                  <TableRow key={c._id} hover>
                    <TableCell>
                      <Typography
                        variant="body2" fontWeight={600} sx={{ cursor: 'pointer', color: '#1E6B7B' }}
                        onClick={() => navigate(`/dashboard/counsellor/cases/${c._id}`)}
                      >
                        {c.reportNumber}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">{c.title}</Typography>
                    </TableCell>
                    <TableCell>
                      {c.anonymous ? (
                        <Chip size="small" icon={<VisibilityOff sx={{ fontSize: 14 }} />} label="Anonymous"
                          sx={{ bgcolor: '#E8EEFF', color: '#2B3A67', fontWeight: 600 }} />
                      ) : (
                        <Typography variant="body2">{c.reporterName}</Typography>
                      )}
                    </TableCell>
                    <TableCell><Chip size="small" label={statusLabel(c.status)} color={statusColor(c.status)} /></TableCell>
                    <TableCell><Chip size="small" label={pr.label} color={pr.color} /></TableCell>
                    <TableCell sx={{ minWidth: 200 }}>
                      <TextField
                        select size="small" fullWidth
                        value={assignments[c._id] || ''}
                        onChange={(e) => setAssignments({ ...assignments, [c._id]: e.target.value })}
                      >
                        <MenuItem value=""><em>Unassigned</em></MenuItem>
                        {counsellors.map((csl) => (
                          <MenuItem key={csl.id} value={csl.id}>{csl.name}</MenuItem>
                        ))}
                      </TextField>
                    </TableCell>
                    <TableCell>
                      {c.assignedCounsellorName || <Typography variant="caption" color="text.secondary">—</Typography>}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small" variant="outlined" startIcon={<SwapHoriz />}
                        disabled={saving === c._id || !assignments[c._id]}
                        onClick={() => handleAssign(c._id)}
                      >
                        {saving === c._id ? '…' : 'Assign'}
                      </Button>
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Delete case">
                        <IconButton size="small" color="error" onClick={() => setDeleteTarget(c)}>
                          <DeleteOutline fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {counsellors.length === 0 && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          No counsellor directory is available in the mock backend. Seed counsellor accounts will appear here once the directory endpoint returns data.
        </Alert>
      )}

      {/* Delete confirmation */}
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

export default CaseCoordination;
