import React, { useState, useEffect } from 'react';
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
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  IconButton,
  Tooltip,
  Skeleton,
  CircularProgress,
} from '@mui/material';
import { PersonAdd, DeleteOutline, SupportAgent } from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';

const CounsellorManagement = () => {
  const [counsellors, setCounsellors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchCounsellors();
  }, []);

  const fetchCounsellors = async () => {
    try {
      setError('');
      const res = await api.get('/api/coordinator/counsellors');
      setCounsellors(res.data.data.counsellors);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load counsellors');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    setFormError('');
    if (!form.name || !form.email || !form.password) {
      setFormError('All fields are required');
      return;
    }
    if (form.password.length < 8) {
      setFormError('Temporary password must be at least 8 characters');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/coordinator/counsellors', form);
      toast.success('Counsellor onboarded');
      setDialogOpen(false);
      setForm({ name: '', email: '', password: '' });
      await fetchCounsellors();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to onboard counsellor');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/coordinator/counsellors/${deleteTarget.id}`);
      toast.success(`${deleteTarget.name} has been deleted`);
      setDeleteTarget(null);
      await fetchCounsellors();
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
        <Skeleton variant="rectangular" height={380} sx={{ borderRadius: 2, mt: 2 }} />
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
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SupportAgent sx={{ color: '#1E6B7B' }} />
            <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942' }}>
              Counsellor Management
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" paragraph>
            Onboard Confidential Counsellors, monitor their case workload, and manage account access.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<PersonAdd />} onClick={() => { setFormError(''); setDialogOpen(true); }}>
          Onboard Counsellor
        </Button>
      </Box>

      <Paper sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Active Cases</TableCell>
                <TableCell>Total Cases</TableCell>
                <TableCell>Onboarded</TableCell>
                <TableCell align="right">Access</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {counsellors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary">No counsellors found.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                counsellors.map((c) => (
                  <TableRow key={c.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{c.name}</Typography>
                    </TableCell>
                    <TableCell>{c.email}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={c.status === 'active' ? 'Active' : 'Deactivated'}
                        color={c.status === 'active' ? 'success' : 'default'}
                        variant={c.status === 'active' ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={c.activeCases} color={c.activeCases > 3 ? 'warning' : 'default'} />
                    </TableCell>
                    <TableCell>{c.totalCases}</TableCell>
                    <TableCell>{c.createdAt ? format(new Date(c.createdAt), 'MMM dd, yyyy') : '—'}</TableCell>
                    <TableCell align="right">
                      <Tooltip title="Delete counsellor">
                        <IconButton size="small" color="error" onClick={() => setDeleteTarget(c)}>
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
        Deleting a counsellor removes their account and unassigns their active cases back to the
        triage queue. Their past case history and audit entries are preserved.
      </Alert>

      {/* Delete confirmation */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Counsellor?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This will permanently remove <strong>{deleteTarget?.name}</strong> ({deleteTarget?.email})
            and unassign their {deleteTarget?.activeCases ?? 0} active case(s). This action is recorded in the audit log.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Onboard dialog */}
      <Dialog open={dialogOpen} onClose={() => !saving && setDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Onboard Confidential Counsellor</DialogTitle>
        <DialogContent>
          {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}
          <TextField
            fullWidth label="Full Name" margin="normal" required autoFocus
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <TextField
            fullWidth label="Work Email" type="email" margin="normal" required
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <TextField
            fullWidth label="Temporary Password" type="password" margin="normal" required
            helperText="Minimum 8 characters — share securely with the new counsellor."
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : <PersonAdd />}>
            {saving ? 'Creating…' : 'Create Account'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CounsellorManagement;
