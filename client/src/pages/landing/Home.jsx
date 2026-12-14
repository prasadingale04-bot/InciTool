import React from 'react';
import { Box } from '@mui/material';
import Navbar from '../../components/landing/Navbar';
import HeroSection from '../../components/landing/HeroSection';
import TrustSection from '../../components/landing/TrustSection';
import CTASection from '../../components/landing/CTASection';
import Footer from '../../components/landing/Footer';

const Home = () => {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: '#F4F7FA' }}>
      <Navbar />
      <Box sx={{ flexGrow: 1 }}>
        <HeroSection />
        <TrustSection />
        <CTASection />
      </Box>
      <Footer />
    </Box>
  );
};

export default Home;
