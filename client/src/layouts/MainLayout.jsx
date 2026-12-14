import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Box,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Avatar,
  Menu,
  MenuItem,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  Description,
  Assignment,
  Analytics,
  Logout,
  Person,
  Notifications as NotificationsIcon,
  History,
  SupportAgent,
  Group,
  Gavel,
  Favorite,
  EventNote,
  RateReview,
  Folder,
  StickyNote2,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/NotificationBell';

const drawerWidth = 240;

const MainLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [anchorEl, setAnchorEl] = React.useState(null);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleMenuClose();
    navigate('/');
  };

  const getMenuItems = () => {
    const items = [];

    if (user?.role === 'reporter') {
      items.push(
        { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard/reporter' },
        { text: 'Submit Report', icon: <Description />, path: '/dashboard/reporter/submit-report' },
        { text: 'My Reports', icon: <Assignment />, path: '/dashboard/reporter/my-reports' },
        { text: 'Confidential Counselling', icon: <Favorite />, path: '/dashboard/reporter/counselling' },
        { text: 'Employee Feedback', icon: <RateReview />, path: '/dashboard/reporter/feedback' }
      );
    }

    if (user?.role === 'counsellor' || user?.role === 'coordinator') {
      items.push(
        { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard/counsellor' },
        { text: 'Case Management', icon: <Assignment />, path: '/dashboard/counsellor/cases' }
      );
      if (user?.role === 'counsellor') {
        items.push({ text: 'Counselling', icon: <EventNote />, path: '/dashboard/counsellor/counselling' });
        items.push({ text: 'My Notes', icon: <StickyNote2 />, path: '/dashboard/counsellor/notes' });
        items.push({ text: 'Document Repository', icon: <Folder />, path: '/dashboard/counsellor/documents' });
      }
    }

    if (user?.role === 'coordinator') {
      items.push(
        { text: 'Coordination', icon: <Assignment />, path: '/dashboard/coordinator/coordination' },
        { text: 'Team Profiles', icon: <SupportAgent />, path: '/dashboard/coordinator/team' },
        { text: 'Counselling', icon: <EventNote />, path: '/dashboard/coordinator/counselling' },
        { text: 'Feedback', icon: <RateReview />, path: '/dashboard/coordinator/feedback' },
        { text: 'Document Repository', icon: <Folder />, path: '/dashboard/coordinator/documents' },
        { text: 'Reporters', icon: <Group />, path: '/dashboard/coordinator/reporters' },
        { text: 'Analytics', icon: <Analytics />, path: '/dashboard/coordinator/analytics' },
        { text: 'Audit Log', icon: <History />, path: '/dashboard/coordinator/audit-log' }
      );
    }

    items.push({ text: 'Notifications', icon: <NotificationsIcon />, path: '/dashboard/notifications' });

    return items;
  };

  const drawer = (
    <div>
      <Toolbar>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Gavel sx={{ color: '#FFFFFF', fontSize: 26 }} />
          <Typography variant="h6" noWrap component="div" sx={{ color: '#FFFFFF', fontWeight: 700 }}>
            InciTool
          </Typography>
        </Box>
      </Toolbar>
      <Divider />
      <List sx={{
        '& .MuiListItemIcon-root': { color: '#FFFFFF', minWidth: 40 },
        '& .MuiListItemText-primary': { color: '#FFFFFF' },
      }}>
        {getMenuItems().map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              selected={location.pathname === item.path}
              onClick={() => {
                navigate(item.path);
                setMobileOpen(false);
              }}
              sx={{
                '&:hover': { bgcolor: 'rgba(255,255,255,0.10)' },
                '&.Mui-selected': {
                  bgcolor: 'rgba(30,107,123,0.55)',
                  '&:hover': { bgcolor: 'rgba(30,107,123,0.7)' },
                },
              }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </div>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            InciTool - Incident Reporting Platform
          </Typography>
          <NotificationBell />
          <IconButton onClick={handleMenuOpen} size="large">
            <Avatar sx={{ width: 32, height: 32 }}>
              <Person />
            </Avatar>
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
          >
            <MenuItem disabled>
              <Typography variant="body2">{user?.name}</Typography>
            </MenuItem>
            <MenuItem onClick={handleLogout}>
              <ListItemIcon>
                <Logout fontSize="small" />
              </ListItemIcon>
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          mt: 8,
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
};

export default MainLayout;
