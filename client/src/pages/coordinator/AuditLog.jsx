import React, { useState, useEffect, useMemo } from 'react';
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
  Drawer,
  IconButton,
  Skeleton,
  Button,
  Tooltip,
} from '@mui/material';
import { Download, Visibility, Lock, Close } from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';

const ACTION_TYPES = [
  'all',
  'login',
  'report',
  'status',
  'priority',
  'assign',
  'note',
  'message',
  'archive',
];

const classifyAction = (action = '') => {
  const a = action.toLowerCase();
  if (a.includes('logged in') || a.includes('two-factor') || a.includes('verification')) return 'login';
  if (a.includes('submitted report') || a.includes('registered')) return 'report';
  if (a.includes('status')) return 'status';
  if (a.includes('priority')) return 'priority';
  if (a.includes('assigned')) return 'assign';
  if (a.includes('note')) return 'note';
  if (a.includes('message')) return 'message';
  if (a.includes('archiv') || a.includes('closed')) return 'archive';
  return 'other';
};

const TYPE_COLORS = {
  login: '#5A6B7C',
  report: '#1B6B4A',
  status: '#1D4ED8',
  priority: '#9A5B13',
  assign: '#7C3AED',
  note: '#1E6B7B',
  message: '#1E6B7B',
  archive: '#0F2942',
  other: '#5A6B7C',
};

const AuditLog = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actorFilter, setActorFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [caseFilter, setCaseFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selected, setSelected] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    fetchLog();
  }, []);

  const fetchLog = async () => {
    try {
      setError('');
      const res = await api.get('/api/coordinator/audit-log');
      setEntries(res.data.data.entries);
    } catch (err) {
      setError(err.response?.data?.message || 'Access denied or failed to load audit log');
    } finally {
      setLoading(false);
    }
  };

  const actors = useMemo(() => [...new Set(entries.map((e) => e.actor))], [entries]);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (actorFilter && e.actor !== actorFilter) return false;
      if (typeFilter !== 'all' && classifyAction(e.action) !== typeFilter) return false;
      if (caseFilter && !(e.caseId || '').toLowerCase().includes(caseFilter.toLowerCase()) && !e.action.toLowerCase().includes(caseFilter.toLowerCase())) return false;
      if (dateFrom && new Date(e.at) < new Date(dateFrom)) return false;
      if (dateTo && new Date(e.at) > new Date(dateTo + 'T23:59:59')) return false;
      return true;
    });
  }, [entries, actorFilter, typeFilter, caseFilter, dateFrom, dateTo]);

  const exportCsv = () => {
    const header = 'Timestamp,Actor,Role,Action,Case ID\n';
    const rows = filtered
      .map((e) =>
        [
          e.at,
          `"${(e.actor || '').replace(/"/g, '""')}"`,
          e.actorRole || '',
          `"${(e.action || '').replace(/"/g, '""')}"`,
          e.caseId || '',
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `incitool-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} audit entries`);
  };

  const openInspector = (entry) => {
    setSelected(entry);
    setDrawerOpen(true);
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={300} height={48} />
        <Skeleton variant="rectangular" height={420} sx={{ borderRadius: 2, mt: 2 }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        {error} — the audit log is restricted to the Counselling Administrator role.
      </Alert>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
        <Lock sx={{ color: '#2B3A67' }} />
        <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942' }}>
          Audit Log
        </Typography>
      </Box>
      <Typography variant="body2" color="text.secondary" paragraph>
        Immutable-style record of critical system and case actions. Counselling Administrator access only.
        Entries cannot be edited or deleted through the application.
      </Typography>

      <Paper sx={{ p: 2.5, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField select size="small" label="Actor" value={actorFilter} onChange={(e) => setActorFilter(e.target.value)} sx={{ minWidth: 180 }}>
            <MenuItem value="">All actors</MenuItem>
            {actors.map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Action type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} sx={{ minWidth: 150 }}>
            {ACTION_TYPES.map((t) => (
              <MenuItem key={t} value={t}>{t === 'all' ? 'All types' : t}</MenuItem>
            ))}
          </TextField>
          <TextField size="small" label="Case / keyword" value={caseFilter} onChange={(e) => setCaseFilter(e.target.value)} sx={{ minWidth: 180 }} />
          <TextField size="small" label="From" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField size="small" label="To" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} InputLabelProps={{ shrink: true }} />
          <Box sx={{ flexGrow: 1 }} />
          <Button variant="outlined" startIcon={<Download />} onClick={exportCsv} disabled={filtered.length === 0}>
            Export CSV
          </Button>
        </Box>
      </Paper>

      <Paper sx={{ overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 560 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell>Timestamp</TableCell>
                <TableCell>Actor</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Case</TableCell>
                <TableCell align="right">Detail</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary">No audit entries match the filters.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((e) => {
                  const type = classifyAction(e.action);
                  return (
                    <TableRow key={e.id} hover>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{format(new Date(e.at), 'MMM dd, yyyy HH:mm:ss')}</TableCell>
                      <TableCell>{e.actor}</TableCell>
                      <TableCell>
                        <Chip size="small" label={e.actorRole || 'system'} variant="outlined" sx={{ textTransform: 'capitalize' }} />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: TYPE_COLORS[type] }} />
                          <Typography variant="body2">{e.action}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{e.caseId || '—'}</TableCell>
                      <TableCell align="right">
                        <Tooltip title="Inspect entry">
                          <IconButton size="small" onClick={() => openInspector(e)}>
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Detail inspector */}
      <Drawer anchor="right" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: { xs: '100vw', sm: 400 }, p: 3, bgcolor: '#F4F7FA', height: '100%' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" fontWeight={700} sx={{ color: '#0F2942' }}>Audit Entry</Typography>
            <IconButton onClick={() => setDrawerOpen(false)}><Close /></IconButton>
          </Box>
          {selected && (
            <Paper elevation={0} sx={{ p: 2.5, border: '1px solid #DCE4EC' }}>
              {[
                ['Entry ID', selected.id],
                ['Timestamp', format(new Date(selected.at), 'MMMM dd, yyyy · HH:mm:ss')],
                ['Actor', selected.actor],
                ['Actor role', selected.actorRole || 'system'],
                ['Action', selected.action],
                ['Case reference', selected.caseId || '—'],
                ['Action type', classifyAction(selected.action)],
                ['Integrity', 'Recorded at write-time; entries are append-only in the mock backend'],
              ].map(([k, v]) => (
                <Box key={k} sx={{ mb: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>{k}</Typography>
                  <Typography variant="body2">{v}</Typography>
                </Box>
              ))}
            </Paper>
          )}
        </Box>
      </Drawer>
    </Box>
  );
};

export default AuditLog;
