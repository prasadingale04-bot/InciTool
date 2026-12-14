import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Chip,
} from '@mui/material';
import { VisibilityOff, Lock } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/landing/Navbar';
import Footer from '../../components/landing/Footer';
import api from '../../services/api';
import toast from 'react-hot-toast';
import AttachmentUpload from '../../components/AttachmentUpload';

const CATEGORIES = [
  'Harassment',
  'Discrimination',
  'Violence',
  'Theft',
  'Misconduct',
  'Other',
];

const AnonymousReport = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    incidentDate: '',
    location: '',
    severity: 'medium',
  });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [trackingId, setTrackingId] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.category || !form.incidentDate) {
      toast.error('Please fill in all required fields');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/api/reports', {
        ...form,
        category: form.category.toLowerCase(),
        anonymous: true,
        attachments: files.map((f) => ({ name: f.name, size: f.size, type: f.type })),
      });
      setTrackingId(res.data.data.report.anonymousTrackingId);
      toast.success('Report submitted anonymously');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#F4F7FA' }}>
      <Navbar />
      <Box sx={{ flexGrow: 1, py: { xs: 4, md: 8 } }}>
        <Container maxWidth="md">
          {trackingId ? (
            <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, border: '1px solid #DCE4EC', borderRadius: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                <Lock sx={{ color: '#1B6B4A' }} />
                <Typography variant="h5" fontWeight={700} sx={{ color: '#0F2942' }}>
                  Report received — anonymously
                </Typography>
              </Box>
              <Alert severity="success" sx={{ mb: 3 }}>
                Your report has been submitted. No identity was collected or stored.
              </Alert>
              <Typography variant="body1" gutterBottom>
                Save your anonymous tracking ID — it is the only way to reference this report:
              </Typography>
              <Box sx={{ my: 3, p: 3, bgcolor: '#E8EEFF', borderRadius: 2, textAlign: 'center' }}>
                <Typography variant="h4" fontWeight={700} sx={{ color: '#2B3A67', letterSpacing: 2 }}>
                  {trackingId}
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" paragraph>
                Keep this ID private. Do not share it with anyone outside the confidential
                reporting process. A counsellor will review your report and you will receive
                updates through the secure channel associated with this ID.
              </Typography>
              <Button variant="contained" onClick={() => navigate('/')} sx={{ mt: 1 }}>
                Back to Home
              </Button>
            </Paper>
          ) : (
            <>
              <Box sx={{ textAlign: 'center', mb: 4 }}>
                <Chip
                  icon={<VisibilityOff sx={{ fontSize: 16 }} />}
                  label="Anonymous mode"
                  sx={{ mb: 2, bgcolor: '#E8EEFF', color: '#2B3A67', fontWeight: 600 }}
                />
                <Typography variant="h3" fontWeight={700} sx={{ color: '#0F2942', mb: 1 }}>
                  Submit an Anonymous Report
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 560, mx: 'auto' }}>
                  No account, name, or identifying details are required. Your report enters the
                  same confidential review process as any other.
                </Typography>
              </Box>

              <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, border: '1px solid #DCE4EC', borderRadius: 3 }}>
                <Box component="form" onSubmit={handleSubmit}>
                  <TextField
                    fullWidth label="Incident Title *" name="title" value={form.title}
                    onChange={handleChange} margin="normal" required
                  />
                  <FormControl fullWidth margin="normal" required>
                    <InputLabel>Category *</InputLabel>
                    <Select name="category" value={form.category} onChange={handleChange} label="Category *">
                      {CATEGORIES.map((c) => (
                        <MenuItem key={c} value={c}>{c}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField
                    fullWidth label="Incident Date *" name="incidentDate" type="date"
                    value={form.incidentDate} onChange={handleChange}
                    margin="normal" required InputLabelProps={{ shrink: true }}
                    inputProps={{ max: new Date().toISOString().slice(0, 10) }}
                  />
                  <FormControl fullWidth margin="normal" required>
                    <InputLabel>Severity / Urgency *</InputLabel>
                    <Select name="severity" value={form.severity} onChange={handleChange} label="Severity / Urgency *">
                      <MenuItem value="low">Low — can wait for routine review</MenuItem>
                      <MenuItem value="medium">Medium — needs timely attention</MenuItem>
                      <MenuItem value="high">High — requires prompt review</MenuItem>
                      <MenuItem value="critical">Critical — immediate attention required</MenuItem>
                    </Select>
                  </FormControl>
                  <TextField
                    fullWidth label="Location (optional)" name="location" value={form.location}
                    onChange={handleChange} margin="normal"
                  />
                  <TextField
                    fullWidth label="Description *" name="description" value={form.description}
                    onChange={handleChange} margin="normal" required multiline minRows={5}
                    placeholder="Describe what happened, when, and who was involved — without identifying yourself."
                  />
                  <Typography variant="subtitle2" sx={{ mt: 1 }}>
                    Evidence / Attachments (optional)
                  </Typography>
                  <AttachmentUpload files={files} onChange={setFiles} />
                  <Alert severity="info" sx={{ my: 2 }}>
                    Do not include your name, contact details, or other identifying information
                    in this form. Anything you write may be visible to authorized counsellors.
                  </Alert>
                  <Button type="submit" variant="contained" size="large" fullWidth disabled={loading} sx={{ py: 1.5 }}>
                    {loading ? 'Submitting…' : 'Submit Anonymous Report'}
                  </Button>
                </Box>
              </Paper>
            </>
          )}
        </Container>
      </Box>
      <Footer />
    </Box>
  );
};

export default AnonymousReport;
