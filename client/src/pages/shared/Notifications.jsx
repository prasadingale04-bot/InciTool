import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Chip,
  CircularProgress,
  Alert,
  Button,
  ToggleButton,
  ToggleButtonGroup,
  Skeleton,
} from '@mui/material';
import {
  ChatBubbleOutline,
  SyncAlt,
  PersonAddAlt,
  DescriptionOutlined,
  DoneAll,
  NotificationsNone,
  OpenInNew,
} from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const TYPE_META = {
  new_message: { label: 'New message', icon: <ChatBubbleOutline fontSize="small" />, color: '#1E6B7B' },
  case_status: { label: 'Status change', icon: <SyncAlt fontSize="small" />, color: '#1D4ED8' },
  case_assigned: { label: 'Case assigned', icon: <PersonAddAlt fontSize="small" />, color: '#9A5B13' },
  report_submitted: { label: 'New report', icon: <DescriptionOutlined fontSize="small" />, color: '#1B6B4A' },
};

const FILTERS = ['all', 'unread', 'new_message', 'case_status', 'case_assigned', 'report_submitted'];

const Notifications = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const fetchNotifications = useCallback(async () => {
    try {
      setError('');
      const res = await api.get('/api/notifications');
      setNotifications(res.data.data.notifications);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Deep link: ?case=<id> marks related notifications read contextually
  useEffect(() => {
    const caseId = searchParams.get('case');
    if (caseId && notifications.length) {
      const related = notifications.filter((n) => n.caseId === caseId && !n.read);
      related.forEach(async (n) => {
        try { await api.post(`/api/notifications/${n.id}/read`); } catch { /* ignore */ }
      });
      if (related.length) {
        setNotifications((prev) => prev.map((n) => (n.caseId === caseId ? { ...n, read: true } : n)));
      }
    }
  }, [searchParams, notifications.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const markRead = async (n) => {
    if (!n.read) {
      try {
        await api.post(`/api/notifications/${n.id}/read`);
        setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      } catch { /* ignore */ }
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/api/notifications/read-all');
      setNotifications((prev) => prev.map((x) => ({ ...x, read: true })));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to update notifications');
    }
  };

  const openCase = (n) => {
    markRead(n);
    if (!n.caseId) return;
    if (user?.role === 'reporter') {
      navigate('/dashboard/reporter/my-reports');
    } else {
      navigate(`/dashboard/counsellor/cases/${n.caseId}`);
    }
  };

  const filtered = notifications.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !n.read;
    return n.type === filter;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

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
    <Box maxWidth={860}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942' }}>
            Notification Center
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}` : 'You are all caught up'}
          </Typography>
        </Box>
        <Button variant="outlined" startIcon={<DoneAll />} onClick={markAllRead} disabled={unreadCount === 0}>
          Mark all read
        </Button>
      </Box>

      <Paper sx={{ mt: 3, p: 2, mb: 2 }}>
        <ToggleButtonGroup
          size="small" value={filter} exclusive
          onChange={(e, v) => v && setFilter(v)}
          sx={{ flexWrap: 'wrap' }}
        >
          {FILTERS.map((f) => (
            <ToggleButton key={f} value={f} sx={{ textTransform: 'none', px: 1.5 }}>
              {f === 'all' ? 'All' : f === 'unread' ? `Unread (${unreadCount})` : TYPE_META[f]?.label || f}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Paper>

      <Paper elevation={0} sx={{ border: '1px solid #DCE4EC', borderRadius: 2 }}>
        {filtered.length === 0 ? (
          <Box sx={{ p: 5, textAlign: 'center' }}>
            <NotificationsNone sx={{ fontSize: 40, color: '#5A6B7C', mb: 1 }} />
            <Typography color="text.secondary">No notifications in this view.</Typography>
          </Box>
        ) : (
          <List disablePadding>
            {filtered.map((n, i) => {
              const meta = TYPE_META[n.type] || { label: n.type, icon: <NotificationsNone fontSize="small" />, color: '#5A6B7C' };
              return (
                <ListItemButton
                  key={n.id}
                  onClick={() => openCase(n)}
                  sx={{
                    borderBottom: i < filtered.length - 1 ? '1px solid #DCE4EC' : 'none',
                    bgcolor: n.read ? 'transparent' : 'rgba(30,107,123,0.05)',
                    borderLeft: n.read ? '3px solid transparent' : '3px solid #1E6B7B',
                    alignItems: 'flex-start',
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40, mt: 0.5, color: meta.color }}>{meta.icon}</ListItemIcon>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography variant="body2" fontWeight={n.read ? 400 : 700}>{n.title}</Typography>
                        <Chip size="small" label={meta.label} sx={{ height: 20, fontSize: '0.7rem', bgcolor: `${meta.color}18`, color: meta.color }} />
                      </Box>
                    }
                    secondary={
                      <>
                        <Typography variant="body2" color="text.secondary">{n.body}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {format(new Date(n.at), 'MMM dd, yyyy · HH:mm')}
                        </Typography>
                      </>
                    }
                  />
                  {n.caseId && <OpenInNew fontSize="small" sx={{ color: '#5A6B7C', mt: 1 }} />}
                </ListItemButton>
              );
            })}
          </List>
        )}
      </Paper>
    </Box>
  );
};

export default Notifications;
