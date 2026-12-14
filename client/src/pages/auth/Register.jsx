import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  LinearProgress,
} from '@mui/material';
import api from '../../services/api';
import toast from 'react-hot-toast';
import Navbar from '../../components/landing/Navbar';

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const passwordScore = (() => {
    const p = formData.password || '';
    let score = 0;
    if (p.length >= 8) score += 1;
    if (p.length >= 12) score += 1;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score += 1;
    if (/\d/.test(p)) score += 1;
    if (/[^A-Za-z0-9]/.test(p)) score += 1;
    return score; // 0..5
  })();

  const strengthMeta = [
    { label: '', color: 'inherit' },
    { label: 'Weak', color: '#B42318' },
    { label: 'Fair', color: '#9A5B13' },
    { label: 'Good', color: '#1E6B7B' },
    { label: 'Strong', color: '#1B6B4A' },
    { label: 'Very strong', color: '#1B6B4A' },
  ][passwordScore];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    try {
      await api.post('/api/auth/register', formData);
      setSuccess(true);
      toast.success('Registration successful. Please check your email to verify.');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
      toast.error('Registration failed');
    }
  };

  if (success) {
    return (
      <Box>
        <Navbar />
        <Container maxWidth="sm" sx={{ mt: 8 }}>
          <Paper elevation={3} sx={{ p: 4 }}>
            <Alert severity="success" sx={{ mb: 2 }}>
              Registration successful!
            </Alert>
            <Typography variant="body1" gutterBottom>
              Please check your email to verify your account before logging in.
            </Typography>
            <Box sx={{ mt: 3, textAlign: 'center' }}>
              <Link to="/login" style={{ textDecoration: 'none' }}>
                <Button variant="contained">Go to Login</Button>
              </Link>
            </Box>
          </Paper>
        </Container>
      </Box>
    );
  }

  return (
    <Box>
      <Navbar />
      <Container maxWidth="sm" sx={{ mt: 8 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" align="center" gutterBottom>
          Register
        </Typography>
        <Typography variant="body2" align="center" color="text.secondary" gutterBottom>
          Create your InciTool account
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
          <TextField
            fullWidth
            label="Full Name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            margin="normal"
            required
            autoFocus
          />
          <TextField
            fullWidth
            label="Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            margin="normal"
            required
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
          />
          {formData.password && (
            <Box sx={{ mt: -1, mb: 1 }}>
              <LinearProgress
                variant="determinate"
                value={(passwordScore / 5) * 100}
                sx={{
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: '#DCE4EC',
                  '& .MuiLinearProgress-bar': { backgroundColor: strengthMeta.color },
                }}
              />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Use 8+ characters with upper &amp; lower case, a number, and a symbol.
                </Typography>
                <Typography variant="caption" fontWeight={700} sx={{ color: strengthMeta.color }}>
                  {strengthMeta.label}
                </Typography>
              </Box>
            </Box>
          )}
          <TextField
            fullWidth
            label="Confirm Password"
            name="confirmPassword"
            type="password"
            value={formData.confirmPassword}
            onChange={handleChange}
            margin="normal"
            required
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            sx={{ mt: 3, mb: 2 }}
          >
            Register
          </Button>

          <Box sx={{ mt: 2, textAlign: 'center' }}>
            <Typography variant="body2">
              Already have an account?{' '}
              <Link to="/login" style={{ textDecoration: 'none' }}>
                <Typography variant="body2" color="primary" component="span">
                  Login
                </Typography>
              </Link>
            </Typography>
          </Box>
        </Box>
      </Paper>
    </Container>
    </Box>
  );
};

export default Register;
