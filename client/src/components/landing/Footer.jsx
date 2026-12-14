import React from 'react';
import { Box, Container, Typography, Grid, Link as MuiLink } from '@mui/material';
import { Gavel, Lock, AdminPanelSettings } from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';

const Footer = () => {
  return (
    <Box sx={{ backgroundColor: '#0F2942', color: '#FFFFFF', py: 5 }}>
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid item xs={12} md={5}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Gavel sx={{ color: '#7FB3C8' }} />
              <Typography variant="h6" fontWeight={700}>
                InciTool
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ color: '#B9C6D4', lineHeight: 1.7 }}>
              A confidential digital incident reporting and investigation platform.
              Report safely, investigate securely, resolve responsibly.
            </Typography>
          </Grid>
          <Grid item xs={6} md={3}>
            <Typography variant="subtitle2" sx={{ color: '#7FB3C8', mb: 1.5, letterSpacing: 1 }}>
              PLATFORM
            </Typography>
            {[
              ['How It Works', '/how-it-works'],
              ['Features', '/features'],
              ['Security', '/security'],
              ['FAQ', '/faq'],
            ].map(([label, to]) => (
              <MuiLink
                key={label}
                component={RouterLink}
                to={to}
                variant="body2"
                sx={{ display: 'block', color: '#DCE4EC', textDecoration: 'none', mb: 0.8, '&:hover': { color: '#fff' } }}
              >
                {label}
              </MuiLink>
            ))}
          </Grid>
          <Grid item xs={6} md={4}>
            <Typography variant="subtitle2" sx={{ color: '#7FB3C8', mb: 1.5, letterSpacing: 1 }}>
              REPORTING
            </Typography>
            {[
              ['Report an Incident', '/report'],
              ['Anonymous Reporting', '/report?mode=anonymous'],
              ['Identified Reporting', '/report?mode=identified'],
              ['Login', '/login'],
            ].map(([label, to]) => (
              <MuiLink
                key={label}
                component={RouterLink}
                to={to}
                variant="body2"
                sx={{ display: 'block', color: '#DCE4EC', textDecoration: 'none', mb: 0.8, '&:hover': { color: '#fff' } }}
              >
                {label}
              </MuiLink>
            ))}
          </Grid>
        </Grid>
        <Box
          sx={{
            mt: 4,
            pt: 3,
            borderTop: '1px solid rgba(255,255,255,0.12)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography variant="body2" sx={{ color: '#8FA3B5' }}>
            © {new Date().getFullYear()} InciTool. All rights reserved.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Lock sx={{ fontSize: 14, color: '#7FB3C8' }} />
              <Typography variant="caption" sx={{ color: '#8FA3B5' }}>Encrypted session</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <AdminPanelSettings sx={{ fontSize: 14, color: '#7FB3C8' }} />
              <Typography variant="caption" sx={{ color: '#8FA3B5' }}>Audited access</Typography>
            </Box>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
