import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
} from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import Navbar from '../../components/landing/Navbar';
import Footer from '../../components/landing/Footer';

const ROLE_DASHBOARDS = {
  reporter: '/dashboard/reporter',
  counsellor: '/dashboard/counsellor',
  coordinator: '/dashboard/coordinator',
};

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || '/';

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(formData);
      toast.success('Login successful');
      const user = JSON.parse(localStorage.getItem('user'));
      navigate(ROLE_DASHBOARDS[user?.role] || from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#F4F7FA' }}>
      <Navbar />
      <Container maxWidth="sm" sx={{ mt: { xs: 4, sm: 8 }, mb: { xs: 6, sm: 10 }, px: { xs: 2, sm: 0 }, flexGrow: 1 }}>
      <Paper elevation={3} sx={{ p: { xs: 2, sm: 4 } }}>
        <Typography variant="h4" align="center" gutterBottom sx={{ fontSize: { xs: '1.75rem', sm: '2.25rem' } }}>
          InciTool Login
        </Typography>
        <Typography variant="body2" align="center" color="text.secondary" gutterBottom sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
          Digital Incident Reporting and Investigation Platform
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
          <TextField
            fullWidth
            label="Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            margin="normal"
            required
            autoFocus
            sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
          />
          <TextField
            fullWidth
            label="Password"
            name="password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            margin="normal"
            required
            sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            disabled={loading}
            sx={{ mt: 3, mb: 2, fontSize: { xs: '0.9rem', sm: '1rem' } }}
          >
            {loading ? 'Signing in…' : 'Login'}
          </Button>

          <Box sx={{ mt: 2, textAlign: 'center' }}>
            <Link to="/forgot-password" style={{ textDecoration: 'none' }}>
              <Typography variant="body2" color="primary" sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
                Forgot Password?
              </Typography>
            </Link>
          </Box>

          <Box sx={{ mt: 2, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
              Don't have an account?{' '}
              <Link to="/register" style={{ textDecoration: 'none' }}>
                <Typography variant="body2" color="primary" component="span" sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
                  Register
                </Typography>
              </Link>
            </Typography>
          </Box>
        </Box>
      </Paper>
      </Container>
      <Footer />
    </Box>
  );
};

export default Login;
