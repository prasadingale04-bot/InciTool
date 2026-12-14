import React from 'react';
import { Box, Container, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const CTASection = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        background: 'linear-gradient(135deg, #f5f7fa 0%, #e8eef5 100%)',
        textAlign: 'center',
      }}
    >
      <Container maxWidth="md">
        <Typography variant="h3" gutterBottom fontWeight={700} sx={{ mb: 3 }}>
          Ready to Report an Incident?
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ mb: 4 }}>
          Use InciTool to submit your report through a structured and confidential reporting process.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate('/report')}
            sx={{ px: 6, py: 2 }}
          >
            Report an Incident
          </Button>
          <Button
            variant="outlined"
            size="large"
            onClick={() => navigate('/login')}
            sx={{ px: 6, py: 2, borderColor: '#1E6B7B', color: '#1E6B7B' }}
          >
            Login
          </Button>
        </Box>
      </Container>
    </Box>
  );
};

export default CTASection;
