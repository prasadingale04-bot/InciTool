import React from 'react';
import { Box } from '@mui/material';
import Navbar from '../../components/landing/Navbar';
import FeaturesSection from '../../components/landing/FeaturesSection';
import Footer from '../../components/landing/Footer';

const FeaturesPage = () => {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <Box sx={{ flexGrow: 1 }}>
        <FeaturesSection />
      </Box>
      <Footer />
    </Box>
  );
};

export default FeaturesPage;
