import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  Alert,
  CircularProgress,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import api from '../../services/api';
import toast from 'react-hot-toast';
import AttachmentUpload from '../../components/AttachmentUpload';

const SubmitReport = () => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    incidentDate: null,
    location: '',
    personsInvolved: '',
    employeeId: '',
    department: '',
    severity: 'medium',
    anonymous: false,
  });
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [anonymousTrackingId, setAnonymousTrackingId] = useState('');
  const [reportNumber, setReportNumber] = useState('');
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleDateChange = (date) => {
    setFormData({ ...formData, incidentDate: date });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Validation
    if (!formData.title || !formData.description || !formData.category || !formData.incidentDate) {
      toast.error('Please fill in all required fields');
      setLoading(false);
      return;
    }

    try {
      const response = await api.post('/api/reports', {
        ...formData,
        incidentDate: formData.incidentDate.toISOString(),
        attachments: files.map((f) => ({ name: f.name, size: f.size, type: f.type })),
      });

      setSuccess(true);
      setReportNumber(response.data.data.report.reportNumber);
      toast.success('Report submitted successfully');

      if (response.data.data.report.anonymousTrackingId) {
        setAnonymousTrackingId(response.data.data.report.anonymousTrackingId);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit report');
 console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      title: '',
      description: '',
      category: '',
      incidentDate: null,
      location: '',
      personsInvolved: '',
      employeeId: '',
      department: '',
      severity: 'medium',
      anonymous: false,
    });
    setFiles([]);
    setSuccess(false);
    setAnonymousTrackingId('');
    setReportNumber('');
  };

  if (success) {
    return (
      <Box maxWidth={800} mx="auto">
        <Paper elevation={3} sx={{ p: 4 }}>
          <Alert severity="success" sx={{ mb: 3 }}>
            Your incident report has been submitted successfully!
          </Alert>
          
          <Typography variant="h6" gutterBottom>
            Report Details
          </Typography>
          
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Report Number: <strong>{reportNumber || '—'}</strong>
            </Typography>
          </Box>

          {anonymousTrackingId && (
            <Alert severity="info" sx={{ mb: 3 }}>
              <Typography variant="body2">
                <strong>Anonymous Tracking ID:</strong> {anonymousTrackingId}
              </Typography>
              <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                Save this ID to track your report status. Do not share it with others.
              </Typography>
            </Alert>
          )}

          <Typography variant="body2" color="text.secondary" paragraph>
            Your report will be reviewed by a confidential counsellor. You will be notified
            of any updates through the notification center.
          </Typography>

          <Button variant="contained" onClick={handleReset} sx={{ mt: 2 }}>
            Submit Another Report
          </Button>
        </Paper>
      </Box>
    );
  }

  return (
    <Box maxWidth={800} mx="auto">
      <Typography variant="h4" gutterBottom>
        Submit Incident Report
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        All reports are treated with strict confidentiality. You may choose to submit
        anonymously if you prefer not to reveal your identity.
      </Typography>

      <Paper elevation={3} sx={{ p: 4 }}>
        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="Incident Title *"
            name="title"
            value={formData.title}
            onChange={handleChange}
            margin="normal"
            required
            autoFocus
          />

          <FormControl fullWidth margin="normal" required>
            <InputLabel>Category *</InputLabel>
            <Select
              name="category"
              value={formData.category}
              onChange={handleChange}
              label="Category *"
            >
              <MenuItem value="harassment">Harassment</MenuItem>
              <MenuItem value="discrimination">Discrimination</MenuItem>
              <MenuItem value="violence">Violence</MenuItem>
              <MenuItem value="theft">Theft</MenuItem>
              <MenuItem value="misconduct">Misconduct</MenuItem>
              <MenuItem value="other">Other</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth margin="normal" required>
            <InputLabel>Severity / Urgency *</InputLabel>
            <Select
              name="severity"
              value={formData.severity}
              onChange={handleChange}
              label="Severity / Urgency *"
            >
              <MenuItem value="low">Low — can wait for routine review</MenuItem>
              <MenuItem value="medium">Medium — needs timely attention</MenuItem>
              <MenuItem value="high">High — requires prompt review</MenuItem>
              <MenuItem value="critical">Critical — immediate attention required</MenuItem>
            </Select>
          </FormControl>

          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <DatePicker
              label="Incident Date *"
              value={formData.incidentDate}
              onChange={handleDateChange}
              slotProps={{
                textField: {
                  fullWidth: true,
                  margin: 'normal',
                  required: true,
                },
              }}
              maxDate={new Date()}
            />
          </LocalizationProvider>

          <TextField
            fullWidth
            label="Location"
            name="location"
            value={formData.location}
            onChange={handleChange}
            margin="normal"
            placeholder="Where did the incident occur?"
          />

          <TextField
            fullWidth
            label="Persons Involved"
            name="personsInvolved"
            value={formData.personsInvolved}
            onChange={handleChange}
            margin="normal"
            placeholder="Names or descriptions of people involved (if applicable)"
          />

          {!formData.anonymous && (
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                fullWidth
                label="Employee ID"
                name="employeeId"
                value={formData.employeeId}
                onChange={handleChange}
                margin="normal"
                placeholder="e.g. EMP-1042"
              />
              <TextField
                fullWidth
                label="Department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                margin="normal"
                placeholder="e.g. Engineering"
              />
            </Box>
          )}

          <TextField
            fullWidth
            label="Description *"
            name="description"
            value={formData.description}
            onChange={handleChange}
            margin="normal"
            multiline
            rows={6}
            required
            placeholder="Please provide a detailed description of the incident..."
          />

          <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
            Evidence / Attachments (optional)
          </Typography>
          <AttachmentUpload files={files} onChange={setFiles} />

          <FormControlLabel
            control={
              <Switch
                checked={formData.anonymous}
                onChange={handleChange}
                name="anonymous"
                color="primary"
              />
            }
            label="Submit Anonymously"
            sx={{ mt: 2 }}
          />

          {formData.anonymous && (
            <Alert severity="info" sx={{ mt: 2 }}>
              <Typography variant="body2">
                Your identity will not be revealed to counsellors. You will receive
                a tracking ID to follow up on your report.
              </Typography>
            </Alert>
          )}

          <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={loading}
              sx={{ minWidth: 150 }}
            >
              {loading ? <CircularProgress size={24} /> : 'Submit Report'}
            </Button>
            <Button
              type="button"
              variant="outlined"
              size="large"
              onClick={handleReset}
              disabled={loading}
            >
              Clear Form
            </Button>
          </Box>
        </form>
      </Paper>
    </Box>
  );
};

export default SubmitReport;
