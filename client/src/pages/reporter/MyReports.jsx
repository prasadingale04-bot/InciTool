import React, { useState, useEffect, useCallback } from 'react';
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
  Drawer,
  IconButton,
  Divider,
  TextField,
  Button,
  Skeleton,
  Tooltip,
} from '@mui/material';
import { format } from 'date-fns';
import { Close, VisibilityOff, Send, Lock } from '@mui/icons-material';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { statusLabel, statusColor, priorityMeta } from '../../utils/caseHelpers';

const MyReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null); // full report detail
  const [detailLoading, setDetailLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await api.get('/api/reports');
      setReports(response.data.data.reports);
    } catch (err) {
      setError('Failed to fetch reports');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openDetail = async (report) => {
    setDrawerOpen(true);
    setDetailLoading(true);
    try {
      const res = await api.get(`/api/reports/${report._id}`);
      setSelected(res.data.data.report);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load report');
      setDrawerOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshDetail = async () => {
    if (!selected) return;
    const res = await api.get(`/api/reports/${selected._id}`);
    setSelected(res.data.data.report);
  };

  const handleSendMessage = async () => {
    if (!message.trim()) return;
    setSending(true);
    try {
      await api.post(`/api/cases/${selected._id}/messages`, { content: message.trim() });
      setMessage('');
      await refreshDetail();
      toast.success('Message sent to your counsellor');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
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
      <Typography variant="h4" gutterBottom fontWeight={700} sx={{ color: '#0F2942' }}>
        My Reports
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Track your submitted incident reports. Select a report to view details and message your counsellor.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {reports.length === 0 ? (
        <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: '1px solid #DCE4EC' }}>
          <Typography variant="h6" color="text.secondary">
            No reports submitted yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Submit your first incident report to get started
          </Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #DCE4EC' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Report Number</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Incident Date</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Submitted On</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {reports.map((report) => (
                <TableRow
                  key={report._id}
                  hover
                  sx={{ cursor: 'pointer', '&:hover': { backgroundColor: '#F4F7FA' } }}
                  onClick={() => openDetail(report)}
                >
                  <TableCell>
                    <Typography variant="body2" fontWeight="medium">
                      {report.reportNumber}
                    </Typography>
                  </TableCell>
                  <TableCell>{report.title}</TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                      {report.category}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {format(new Date(report.incidentDate), 'MMM dd, yyyy')}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={statusLabel(report.status)}
                      color={statusColor(report.status)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={priorityMeta(report.priority).label}
                      color={priorityMeta(report.priority).color}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {format(new Date(report.createdAt), 'MMM dd, yyyy')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Report detail drawer */}
      <Drawer anchor="right" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: { xs: '100vw', sm: 480 }, p: 3, bgcolor: '#F4F7FA', height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
            <Box>
              <Typography variant="h6" fontWeight={700} sx={{ color: '#0F2942' }}>
                {selected?.reportNumber || 'Report'}
              </Typography>
              {selected?.anonymous && (
                <Chip
                  size="small" icon={<VisibilityOff sx={{ fontSize: 14 }} />}
                  label="Anonymous"
                  sx={{ mt: 0.5, bgcolor: '#E8EEFF', color: '#2B3A67', fontWeight: 600 }}
                />
              )}
            </Box>
            <IconButton onClick={() => setDrawerOpen(false)}><Close /></IconButton>
          </Box>

          {detailLoading || !selected ? (
            <Box sx={{ flexGrow: 1 }}>
              <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 2, mb: 2 }} />
              <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 2 }} />
            </Box>
          ) : (
            <Box sx={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Paper elevation={0} sx={{ p: 2.5, border: '1px solid #DCE4EC' }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>{selected.title}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, whiteSpace: 'pre-wrap' }}>
                  {selected.description}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip size="small" label={statusLabel(selected.status)} color={statusColor(selected.status)} />
                  <Chip size="small" label={priorityMeta(selected.priority).label} color={priorityMeta(selected.priority).color} />
                  <Chip size="small" label={selected.category} sx={{ textTransform: 'capitalize' }} variant="outlined" />
                </Box>
                <Divider sx={{ my: 1.5 }} />
                <Typography variant="caption" color="text.secondary" display="block">
                  Incident date: {format(new Date(selected.incidentDate), 'MMM dd, yyyy')} ·
                  Submitted: {format(new Date(selected.createdAt), 'MMM dd, yyyy HH:mm')}
                </Typography>
                {selected.anonymousTrackingId && (
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                    Tracking ID: <strong>{selected.anonymousTrackingId}</strong>
                  </Typography>
                )}
                {selected.attachments?.length > 0 && (
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                    {selected.attachments.length} attachment(s) on file (visible to counsellors only)
                  </Typography>
                )}
              </Paper>

              {/* Secure messaging */}
              <Paper elevation={0} sx={{ p: 2.5, border: '1px solid #DCE4EC', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Lock sx={{ fontSize: 16, color: '#2B3A67' }} />
                  <Typography variant="subtitle2" fontWeight={700} sx={{ color: '#0F2942' }}>
                    Secure Messages
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                  Visible only to you and your assigned counsellor.
                </Typography>
                <Box sx={{ flexGrow: 1, maxHeight: 260, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1, mb: 1.5 }}>
                  {selected.messages.length === 0 && (
                    <Typography variant="body2" color="text.secondary">No messages yet.</Typography>
                  )}
                  {selected.messages.map((m) => (
                    <Box
                      key={m.id}
                      sx={{
                        alignSelf: m.isCounsellor ? 'flex-start' : 'flex-end',
                        maxWidth: '85%',
                        p: 1.25,
                        borderRadius: 2,
                        bgcolor: m.isCounsellor ? '#F4F7FA' : '#E8EEFF',
                        border: '1px solid #DCE4EC',
                      }}
                    >
                      <Typography variant="caption" fontWeight={700} color={m.isCounsellor ? '#0F2942' : '#2B3A67'} display="block">
                        {m.senderName}
                      </Typography>
                      <Typography variant="body2">{m.content}</Typography>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
                        {format(new Date(m.at), 'MMM dd, HH:mm')}
                      </Typography>
                    </Box>
                  ))}
                </Box>
                {!['closed', 'archived'].includes(selected.status) && (
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <TextField
                      fullWidth size="small" placeholder="Message your counsellor…"
                      value={message} onChange={(e) => setMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
                    />
                    <Button variant="contained" onClick={handleSendMessage} disabled={sending || !message.trim()}>
                      <Send fontSize="small" />
                    </Button>
                  </Box>
                )}
              </Paper>
            </Box>
          )}
        </Box>
      </Drawer>
    </Box>
  );
};

export default MyReports;
