import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Box,
  ListItemIcon,
  ListItemText,
  Divider,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Gavel,
  VisibilityOff,
  Person,
  ExpandMore,
  Home as HomeIcon,
  InfoOutlined,
  HelpOutline,
  Login as LoginIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [anchorEl, setAnchorEl] = useState(null);
  const [reportAnchorEl, setReportAnchorEl] = useState(null);
  const navigate = useNavigate();

  const handleMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);
  const handleReportOpen = (event) => setReportAnchorEl(event.currentTarget);
  const handleReportClose = () => setReportAnchorEl(null);

  const go = (path) => {
    navigate(path);
    handleMenuClose();
    handleReportClose();
  };

  const goAbout = () => go('/about');

  const navLinks = [
    { label: 'Home', action: () => go('/') },
    { label: 'About', action: goAbout },
    { label: 'How It Works', action: () => go('/how-it-works') },
    { label: 'Security', action: () => go('/security') },
    { label: 'Counselling Team', action: () => go('/counselling-team') },
    { label: 'FAQ', action: () => go('/faq') },
  ];

  const reportOptions = [
    {
      icon: <VisibilityOff fontSize="small" />,
      label: 'Anonymous Report',
      desc: 'No identity required',
      path: '/report?mode=anonymous',
    },
    {
      icon: <Person fontSize="small" />,
      label: 'Identified Report',
      desc: 'Direct counsellor contact',
      path: '/report?mode=identified',
    },
  ];

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: 'white',
        color: 'text.primary',
        borderBottom: '1px solid #DCE4EC',
        py: 0.5,
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', minHeight: { xs: 56, md: 64 } }}>
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}
          onClick={() => go('/')}
        >
          <Gavel sx={{ color: 'primary.main', fontSize: 30 }} />
          <Typography variant="h6" component="div" sx={{ fontWeight: 700, color: 'primary.main' }}>
            InciTool
          </Typography>
        </Box>

        {isMobile ? (
          <>
            <IconButton edge="end" color="inherit" onClick={handleMenuOpen} aria-label="menu">
              <MenuIcon />
            </IconButton>
            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
              {navLinks.map((item) => (
                <MenuItem key={item.label} onClick={item.action}>
                  {item.label}
                </MenuItem>
              ))}
              <Divider />
              <MenuItem onClick={() => go('/login')}>
                <ListItemIcon><LoginIcon fontSize="small" /></ListItemIcon>
                Login
              </MenuItem>
              <MenuItem onClick={() => go('/report')} sx={{ color: 'secondary.main' }}>
                <ListItemIcon><VisibilityOff fontSize="small" /></ListItemIcon>
                Report an Incident
              </MenuItem>
            </Menu>
          </>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {navLinks.map((item) => (
              <Button
                key={item.label}
                color="inherit"
                onClick={item.action}
                sx={{ textTransform: 'none', color: 'text.primary', '&:hover': { color: 'secondary.main' } }}
              >
                {item.label}
              </Button>
            ))}
            <Button color="inherit" onClick={() => go('/login')} sx={{ textTransform: 'none', color: 'text.primary', '&:hover': { color: 'secondary.main' } }}>
              Login
            </Button>
            <Button
              variant="contained"
              onClick={handleReportOpen}
              endIcon={<ExpandMore />}
              sx={{ textTransform: 'none', ml: 1 }}
            >
              Report an Incident
            </Button>
            <Menu
              anchorEl={reportAnchorEl}
              open={Boolean(reportAnchorEl)}
              onClose={handleReportClose}
              PaperProps={{ sx: { mt: 1, minWidth: 260 } }}
            >
              {reportOptions.map((opt) => (
                <MenuItem key={opt.label} onClick={() => go(opt.path)} sx={{ py: 1.25 }}>
                  <ListItemIcon sx={{ color: 'secondary.main' }}>{opt.icon}</ListItemIcon>
                  <ListItemText
                    primary={opt.label}
                    secondary={opt.desc}
                    primaryTypographyProps={{ fontWeight: 600 }}
                  />
                </MenuItem>
              ))}
            </Menu>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
