import React from 'react';
import { Box, Container, Grid, Typography, Card, CardContent } from '@mui/material';
import {
  VisibilityOff,
  AdminPanelSettings,
  PhonelinkLock,
  History,
} from '@mui/icons-material';

const TrustSection = () => {
  const trustItems = [
    {
      icon: <VisibilityOff sx={{ fontSize: 40, color: 'secondary.main' }} />,
      title: 'Anonymity Protection',
      description:
        'Report anonymously with a private tracking ID. Your identity is never exposed to unauthorized users.',
    },
    {
      icon: <AdminPanelSettings sx={{ fontSize: 40, color: 'secondary.main' }} />,
      title: 'Role-Based Access',
      description:
        'Reporters, Confidential Counsellors, and the Counselling Administrator each see only what their role permits.',
    },
    {
      icon: <PhonelinkLock sx={{ fontSize: 40, color: 'secondary.main' }} />,
      title: 'Two-Factor Authentication',
      description:
        'An extra verification step protects counsellor and counselling administrator accounts from unauthorized access.',
    },
    {
      icon: <History sx={{ fontSize: 40, color: 'secondary.main' }} />,
      title: 'Full Auditability',
      description:
        'Every critical action — assignments, status changes, messages — is recorded for accountability.',
    },
  ];

  return (
    <Box sx={{ py: { xs: 6, md: 8 }, backgroundColor: '#FFFFFF' }}>
      <Container maxWidth="lg">
        <Typography variant="h4" align="center" fontWeight={700} sx={{ mb: 1, color: 'text.primary' }}>
          Trust at Every Layer
        </Typography>
        <Typography variant="body1" align="center" color="text.secondary" sx={{ mb: 5, maxWidth: 640, mx: 'auto' }}>
          InciTool is designed so that people can come forward safely — and only the right people
          can ever see what they shared.
        </Typography>
        <Grid container spacing={3}>
          {trustItems.map((item, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <Card
                sx={{
                  height: '100%',
                  textAlign: 'center',
                  boxShadow: 0,
                  border: '1px solid #DCE4EC',
                  transition: 'border-color 0.2s, transform 0.2s',
                  '&:hover': { borderColor: 'secondary.main', transform: 'translateY(-2px)' },
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ mb: 2, display: 'flex', justifyContent: 'center' }}>{item.icon}</Box>
                  <Typography variant="h6" gutterBottom fontWeight={600}>
                    {item.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {item.description}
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

export default TrustSection;
