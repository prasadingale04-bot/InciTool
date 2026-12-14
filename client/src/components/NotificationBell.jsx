import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Box,
  Typography,
  Divider,
  Button,
  CircularProgress,
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  DoneAll,
  ChatBubbleOutline,
  SyncAlt,
  PersonAddAlt,
  DescriptionOutlined,
  NotificationsNone,
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import api from '../services/api';

const TYPE_ICONS = {
  new_message: <ChatBubbleOutline fontSize="small" sx={{ color: '#1E6B7B' }} />,
  case_status: <SyncAlt fontSize="small" sx={{ color: '#1D4ED8' }} />,
  case_assigned: <PersonAddAlt fontSize="small" sx={{ color: '#9A5B13' }} />,
  report_submitted: <DescriptionOutlined fontSize="small" sx={{ color: '#1B6B4A' }} />,
};
const DEFAULT_ICON = <NotificationsNone fontSize="small" sx={{ color: '#5A6B7C' }} />;

const NotificationBell = () => {
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/api/notifications');
      setNotifications(res.data.data.notifications.slice(0, 8));
      setUnread(res.data.data.unreadCount);
    } catch {
      // Notifications are non-critical — fail silently
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(true);
    const t = setInterval(() => fetchNotifications(true), 30000);
    return () => clearInterval(t);
  }, [fetchNotifications]);

  const handleOpen = (e) => {
    setAnchorEl(e.currentTarget);
    fetchNotifications(true);
  };

  const handleClose = () => setAnchorEl(null);

  const markRead = async (n) => {
    if (!n.read) {
      try {
        await api.post(`/api/notifications/${n.id}/read`);
        setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
        setUnread((u) => Math.max(0, u - 1));
      } catch { /* ignore */ }
    }
    if (n.caseId) {
      handleClose();
      // Deep link depends on role — resolved by the notifications page route guards
      navigate(`/dashboard/notifications?case=${n.caseId}`);
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/api/notifications/read-all');
      setNotifications((prev) => prev.map((x) => ({ ...x, read: true })));
      setUnread(0);
    } catch { /* ignore */ }
  };

  return (
    <>
      <IconButton color="inherit" onClick={handleOpen} aria-label="notifications">
        <Badge badgeContent={unread} color="error" max={99}>
          <NotificationsIcon />
        </Badge>
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        PaperProps={{ sx: { width: 360, maxHeight: 480 } }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 2, py: 1 }}>
          <Typography variant="subtitle2" fontWeight={700}>Notifications</Typography>
          {unread > 0 && (
            <Button size="small" startIcon={<DoneAll />} onClick={markAllRead} sx={{ textTransform: 'none' }}>
              Mark all read
            </Button>
          )}
        </Box>
        <Divider />
        {loading && notifications.length === 0 ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}><CircularProgress size={24} /></Box>
        ) : notifications.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>
            You're all caught up.
          </Typography>
        ) : (
          notifications.map((n) => (
            <MenuItem
              key={n.id}
              onClick={() => markRead(n)}
              sx={{
                py: 1.25,
                bgcolor: n.read ? 'transparent' : 'rgba(30,107,123,0.06)',
                borderLeft: n.read ? '3px solid transparent' : '3px solid #1E6B7B',
                whiteSpace: 'normal',
              }}
            >
              <Box sx={{ display: 'flex', gap: 1.25, width: '100%' }}>
                <Box sx={{ mt: 0.25 }}>{TYPE_ICONS[n.type] || DEFAULT_ICON}</Box>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="body2" fontWeight={n.read ? 400 : 700}>{n.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{n.body}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
                    {formatDistanceToNow(new Date(n.at), { addSuffix: true })}
                  </Typography>
                </Box>
                {!n.read && <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#1D4ED8', mt: 1, flexShrink: 0 }} />}
              </Box>
            </MenuItem>
          ))
        )}
        <Divider />
        <MenuItem onClick={() => { handleClose(); navigate('/dashboard/notifications'); }} sx={{ justifyContent: 'center' }}>
          <Typography variant="body2" color="secondary.main" fontWeight={600}>View all notifications</Typography>
        </MenuItem>
      </Menu>
    </>
  );
};

export default NotificationBell;
