import React from 'react';
import { Box, Container, Typography, Grid, Card, CardContent } from '@mui/material';
import {
  Lock,
  AdminPanelSettings,
  Shield,
  History,
  CloudUpload,
  VisibilityOff,
} from '@mui/icons-material';

const SecuritySection = () => {
  const securityFeatures = [
    {
      icon: <Lock />,
      title: 'Authentication',
      description: 'JWT-based authentication with Two-Factor Authentication.',
    },
    {
      icon: <AdminPanelSettings />,
      title: 'Role-Based Access',
      description: 'Access is controlled according to the user\'s role and permissions.',
    },
    {
      icon: <Shield />,
      title: 'Protected Case Data',
      description: 'Sensitive case information is accessible only to authorized users.',
    },
    {
      icon: <History />,
      title: 'Audit Trail',
      description: 'Important system actions are recorded for accountability.',
    },
    {
      icon: <CloudUpload />,
      title: 'Secure Attachments',
      description: 'Case-related files are handled through controlled access.',
    },
    {
      icon: <VisibilityOff />,
      title: 'Privacy-Aware Reporting',
      description: 'Anonymous and identified reporting workflows are supported.',
    },
  ];

  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        backgroundColor: '#F4F7FA',
      }}
    >
      <Container maxWidth="lg">
        <Typography
          variant="h3"
          align="center"
          gutterBottom
          fontWeight={700}
          sx={{ mb: 2, color: '#0F2942' }}
        >
          Security & Confidentiality at the Core
        </Typography>
        <Typography
          variant="h6"
          align="center"
          color="text.secondary"
          sx={{ mb: 6, maxWidth: 800, mx: 'auto' }}
        >
          InciTool is designed around controlled access, secure authentication, confidentiality,
          and accountability throughout the case lifecycle.
        </Typography>

        <Grid container spacing={3}>
          {securityFeatures.map((feature, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <Card
                sx={{
                  height: '100%',
                  backgroundColor: '#FFFFFF',
                  boxShadow: 0,
                  border: '1px solid #DCE4EC',
                  borderRadius: 3,
                  transition: 'border-color 0.2s, transform 0.2s',
                  '&:hover': { borderColor: '#1E6B7B', transform: 'translateY(-2px)' },
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ color: '#1E6B7B', fontSize: 36, mb: 2 }}>{feature.icon}</Box>
                  <Typography variant="h6" gutterBottom fontWeight={600} sx={{ color: '#0F2942' }}>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

export default SecuritySection;
