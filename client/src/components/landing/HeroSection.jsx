import React from 'react';
import { Box, Container, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { VisibilityOff, VerifiedUser } from '@mui/icons-material';

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        background: 'linear-gradient(135deg, #F4F7FA 0%, #E4EEF2 100%)',
        textAlign: 'center',
        borderBottom: '1px solid #DCE4EC',
      }}
    >
      <Container maxWidth="md">
        <Typography
          variant="h2"
          sx={{
            fontWeight: 700,
            mb: 3,
            fontSize: { xs: '2rem', sm: '2.75rem', md: '3.25rem' },
            color: '#0F2942',
            lineHeight: 1.2,
          }}
        >
          Report safely. Investigate securely. Resolve responsibly.
        </Typography>
        <Typography
          variant="h6"
          sx={{ mb: 4, lineHeight: 1.7, color: '#5A6B7C', fontWeight: 400, fontSize: { xs: '1rem', md: '1.15rem' } }}
        >
          InciTool is a confidential digital incident reporting and investigation platform.
          Submit a report anonymously or identified, and let authorized counsellors guide it
          through a structured, accountable case lifecycle.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap', mb: 3 }}>
          <Button
            variant="contained"
            size="large"
            startIcon={<VisibilityOff />}
            onClick={() => navigate('/report?mode=anonymous')}
            sx={{ px: 4, py: 1.5 }}
          >
            Report Anonymously
          </Button>
          <Button
            variant="outlined"
            size="large"
            startIcon={<VerifiedUser />}
            onClick={() => navigate('/report?mode=identified')}
            sx={{ px: 4, py: 1.5, borderColor: '#1E6B7B', color: '#1E6B7B', '&:hover': { borderColor: '#1E6B7B', backgroundColor: 'rgba(30,107,123,0.06)' } }}
          >
            Report with Identity
          </Button>
        </Box>
        <Button
          variant="text"
          onClick={() => navigate('/login')}
          sx={{ textTransform: 'none', color: '#5A6B7C' }}
        >
          Already registered? Sign in to track your reports →
        </Button>
      </Container>
    </Box>
  );
};

export default HeroSection;
