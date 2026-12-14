import React from 'react';
import { Box } from '@mui/material';
import Navbar from '../../components/landing/Navbar';
import SecuritySection from '../../components/landing/SecuritySection';
import Footer from '../../components/landing/Footer';

const SecurityPage = () => {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <Box sx={{ flexGrow: 1 }}>
        <SecuritySection />
      </Box>
      <Footer />
    </Box>
  );
};

export default SecurityPage;
