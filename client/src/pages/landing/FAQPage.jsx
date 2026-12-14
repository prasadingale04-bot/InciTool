import React from 'react';
import { Box } from '@mui/material';
import Navbar from '../../components/landing/Navbar';
import FAQSection from '../../components/landing/FAQSection';
import Footer from '../../components/landing/Footer';

const FAQPage = () => {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <Box sx={{ flexGrow: 1 }}>
        <FAQSection />
      </Box>
      <Footer />
    </Box>
  );
};

export default FAQPage;
