import React from 'react';
import { Box, Container, Typography, Grid, Card, CardContent } from '@mui/material';
import {
  Security,
  VisibilityOff,
  Lock,
  Assignment,
  Chat,
  Note,
  Notifications,
  Dashboard,
  History,
} from '@mui/icons-material';

const FeaturesSection = () => {
  const features = [
    {
      icon: <Security />,
      title: 'Secure Reporting',
      description: 'Submit confidential incident reports through a structured digital process.',
    },
    {
      icon: <VisibilityOff />,
      title: 'Anonymous Reporting',
      description: 'Allow reporters to submit incidents without exposing their identity to unauthorized users.',
    },
    {
      icon: <Lock />,
      title: 'Two-Factor Authentication',
      description: 'Add an additional authentication layer for protected accounts.',
    },
    {
      icon: <Assignment />,
      title: 'Case Management',
      description: 'Manage the complete case lifecycle from submission through investigation and archival.',
    },
    {
      icon: <Chat />,
      title: 'Secure Communication',
      description: 'Provide controlled communication between reporters and authorized counsellors.',
    },
    {
      icon: <Note />,
      title: 'Investigation Notes',
      description: 'Maintain structured investigation information and case history.',
    },
    {
      icon: <Notifications />,
      title: 'Notifications',
      description: 'Keep users informed about relevant case activity and updates.',
    },
    {
      icon: <Dashboard />,
      title: 'Dashboard & Analytics',
      description: 'Provide authorized users with case statistics and operational insights.',
    },
    {
      icon: <History />,
      title: 'Audit Logs',
      description: 'Maintain records of critical system activities for accountability.',
    },
  ];

  return (
    <Box sx={{ py: { xs: 8, md: 12 }, backgroundColor: 'white' }}>
      <Container maxWidth="lg">
        <Typography
          variant="h3"
          align="center"
          gutterBottom
          fontWeight={700}
          sx={{ mb: 2 }}
        >
          Everything Needed for Confidential Case Management
        </Typography>
        <Typography
          variant="h6"
          align="center"
          color="text.secondary"
          sx={{ mb: 6 }}
        >
          Comprehensive features designed for secure incident reporting and investigation.
        </Typography>

        <Grid container spacing={3}>
          {features.map((feature, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <Card
                sx={{
                  height: '100%',
                  boxShadow: 1,
                  transition: 'box-shadow 0.3s, transform 0.3s',
                  '&:hover': { boxShadow: 3, transform: 'translateY(-4px)' },
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ color: 'primary.main', mb: 2, fontSize: 36 }}>
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" gutterBottom fontWeight={600}>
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

export default FeaturesSection;
