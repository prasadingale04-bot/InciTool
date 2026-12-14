import React from 'react';
import { Box, Container, Typography, Button, Grid, Card, CardContent } from '@mui/material';
import { VisibilityOff, Person, ArrowForward } from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../../components/landing/Navbar';
import Footer from '../../components/landing/Footer';

const ReportPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode');

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#F4F7FA' }}>
      <Navbar />
      <Box sx={{ flexGrow: 1, py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <Typography variant="h3" align="center" gutterBottom fontWeight={700} sx={{ color: '#0F2942' }}>
            Choose Your Reporting Method
          </Typography>
          <Typography variant="h6" align="center" color="text.secondary" sx={{ mb: 6 }}>
            Select how you would like to submit your incident report
          </Typography>

          <Grid container spacing={4} justifyContent="center">
            <Grid item xs={12} md={5}>
              <Card
                elevation={0}
                sx={{
                  height: '100%',
                  border: mode === 'anonymous' ? '2px solid #1E6B7B' : '1px solid #DCE4EC',
                  transition: 'box-shadow 0.3s, border-color 0.3s',
                  '&:hover': { boxShadow: 4 },
                }}
              >
                <CardContent sx={{ p: 4, textAlign: 'center' }}>
                  <Box sx={{ fontSize: 56, color: '#2B3A67', mb: 2 }}>
                    <VisibilityOff />
                  </Box>
                  <Typography variant="h5" gutterBottom fontWeight={700} sx={{ color: '#0F2942' }}>
                    Anonymous Report
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Submit without revealing your identity. You will receive a private tracking
                    ID to reference your report.
                  </Typography>
                  <Button
                    variant={mode === 'anonymous' ? 'contained' : 'outlined'}
                    fullWidth
                    size="large"
                    endIcon={<ArrowForward />}
                    onClick={() => navigate('/anonymous-report')}
                  >
                    Submit Anonymously
                  </Button>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={5}>
              <Card
                elevation={0}
                sx={{
                  height: '100%',
                  border: mode === 'identified' ? '2px solid #1E6B7B' : '1px solid #DCE4EC',
                  transition: 'box-shadow 0.3s, border-color 0.3s',
                  '&:hover': { boxShadow: 4 },
                }}
              >
                <CardContent sx={{ p: 4, textAlign: 'center' }}>
                  <Box sx={{ fontSize: 56, color: '#1E6B7B', mb: 2 }}>
                    <Person />
                  </Box>
                  <Typography variant="h5" gutterBottom fontWeight={700} sx={{ color: '#0F2942' }}>
                    Identified Report
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Submit with your identity. This allows direct, secure communication with
                    counsellors throughout the investigation.
                  </Typography>
                  <Button
                    variant={mode === 'identified' ? 'contained' : 'outlined'}
                    fullWidth
                    size="large"
                    endIcon={<ArrowForward />}
                    onClick={() => navigate('/login', { state: { intent: 'report' } })}
                  >
                    Sign in to Report
                  </Button>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
                    Identified reporting requires a free Reporter account.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 4 }}>
            Both reporting methods are handled with strict confidentiality and full auditability.
          </Typography>
        </Container>
      </Box>
      <Footer />
    </Box>
  );
};

export default ReportPage;
