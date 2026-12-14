import React from 'react';
import { Box } from '@mui/material';
import Navbar from '../../components/landing/Navbar';
import HowItWorks from '../../components/landing/HowItWorks';
import Footer from '../../components/landing/Footer';

const HowItWorksPage = () => {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <Box sx={{ flexGrow: 1 }}>
        <HowItWorks />
      </Box>
      <Footer />
    </Box>
  );
};

export default HowItWorksPage;
