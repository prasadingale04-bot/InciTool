import React from 'react';
import { Box, Container, Typography, Card, CardContent, useTheme, useMediaQuery } from '@mui/material';
import { Send, VerifiedUser, Assignment, Search, CheckCircle } from '@mui/icons-material';

const HowItWorks = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const steps = [
    {
      number: '01',
      icon: <Send />,
      title: 'Submit a Report',
      description: 'Report an incident securely using the online reporting form.',
    },
    {
      number: '02',
      icon: <VerifiedUser />,
      title: 'Secure Review',
      description: 'Authorized counsellors review the submitted report.',
    },
    {
      number: '03',
      icon: <Assignment />,
      title: 'Case Assignment',
      description: 'A report can be activated as a case and assigned to the appropriate counsellor.',
    },
    {
      number: '04',
      icon: <Search />,
      title: 'Investigation & Communication',
      description: 'Counsellors manage investigation activities and communicate securely with authorized participants.',
    },
    {
      number: '05',
      icon: <CheckCircle />,
      title: 'Resolution & Archive',
      description: 'Cases progress through their lifecycle and can eventually be closed and archived.',
    },
  ];

  return (
    <Box sx={{ py: { xs: 8, md: 12 }, backgroundColor: '#f5f7fa' }}>
      <Container maxWidth="lg">
        <Typography
          variant="h3"
          align="center"
          gutterBottom
          fontWeight={700}
          sx={{ mb: 2 }}
        >
          How InciTool Works
        </Typography>
        <Typography
          variant="h6"
          align="center"
          color="text.secondary"
          sx={{ mb: 6, maxWidth: 700, mx: 'auto' }}
        >
          A structured process from incident reporting to case resolution.
        </Typography>

        <Box
          sx={{
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            gap: 3,
            alignItems: 'stretch',
          }}
        >
          {steps.map((step, index) => (
            <Box key={index} sx={{ flex: 1, width: '100%' }}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: 2,
                  transition: 'box-shadow 0.3s',
                  '&:hover': { boxShadow: 4 },
                }}
              >
                <CardContent sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Typography
                    variant="overline"
                    color="primary"
                    fontWeight={700}
                    sx={{ fontSize: '1.5rem' }}
                  >
                    {step.number}
                  </Typography>
                  <Box sx={{ color: 'primary.main', my: 2, fontSize: 32 }}>
                    {step.icon}
                  </Box>
                  <Typography variant="h6" gutterBottom fontWeight={600}>
                    {step.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
                    {step.description}
                  </Typography>
                </CardContent>
              </Card>
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
};

export default HowItWorks;
