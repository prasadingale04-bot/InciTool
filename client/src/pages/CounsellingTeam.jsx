import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Container, Typography, Grid, Card, CardContent, CardActions,
  Button, Chip, TextField, MenuItem, Dialog, DialogTitle, DialogContent,
  DialogActions, Avatar, CircularProgress, Alert, InputAdornment,
} from '@mui/material';
import {
  School, WorkHistory, Translate, Email, AdminPanelSettings,
  Search, Close,
} from '@mui/icons-material';
import Navbar from '../components/landing/Navbar';
import Footer from '../components/landing/Footer';
import api from '../services/api';

const photoUrl = (photo) => (photo ? `/api/counselling/team-photo/${photo}` : null);

const InfoRow = ({ icon, label, value }) =>
  value ? (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', mb: 1 }}>
      <Box sx={{ color: '#1E6B7B', mt: 0.2, display: 'flex' }}>{icon}</Box>
      <Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>{label}</Typography>
        <Typography variant="body2" sx={{ fontWeight: 500 }}>{value}</Typography>
      </Box>
    </Box>
  ) : null;

const MemberCard = ({ member, onView }) => (
  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3, border: '1px solid #E3EAF0' }}>
    <CardContent sx={{ flexGrow: 1 }}>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2 }}>
        <Avatar src={photoUrl(member.photo)} sx={{ width: 72, height: 72, bgcolor: '#1E6B7B', fontSize: 28 }}>
          {member.name?.[0]}
        </Avatar>
        <Box>
          <Typography variant="h6" fontWeight={700} sx={{ color: '#0F2942' }}>{member.name}</Typography>
          <Chip size="small" label={member.role === 'coordinator' ? 'Counselling Administrator' : 'Counsellor'}
            color={member.role === 'coordinator' ? 'primary' : 'secondary'} variant="outlined" />
        </Box>
      </Box>
      <InfoRow icon={<School fontSize="small" />} label="Qualifications" value={member.qualifications} />
      <InfoRow icon={<WorkHistory fontSize="small" />} label="Experience" value={member.experience} />
      {member.expertise?.length > 0 && (
        <Box sx={{ mb: 1 }}>
          <Typography variant="caption" color="text.secondary">Areas of Expertise</Typography>
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
            {member.expertise.map((e) => <Chip key={e} size="small" label={e} sx={{ bgcolor: '#EEF4F7' }} />)}
          </Box>
        </Box>
      )}
      {member.languages?.length > 0 && (
        <InfoRow icon={<Translate fontSize="small" />} label="Languages" value={member.languages.join(', ')} />
      )}
      {member.bio && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {member.bio}
        </Typography>
      )}
    </CardContent>
    <CardActions sx={{ px: 2, pb: 2 }}>
      <Button size="small" variant="outlined" onClick={() => onView(member)}>View Profile</Button>
    </CardActions>
  </Card>
);

const CounsellingTeam = () => {
  const [administrator, setAdministrator] = useState([]);
  const [counsellors, setCounsellors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [expertiseFilter, setExpertiseFilter] = useState('');
  const [languageFilter, setLanguageFilter] = useState('');
  const [viewMember, setViewMember] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/api/counselling/team');
        setAdministrator(res.data.data.administrator || []);
        setCounsellors(res.data.data.counsellors || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load the counselling team');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const allExpertise = useMemo(() => {
    const set = new Set();
    [...administrator, ...counsellors].forEach((m) => (m.expertise || []).forEach((e) => set.add(e)));
    return [...set].sort();
  }, [administrator, counsellors]);

  const allLanguages = useMemo(() => {
    const set = new Set();
    [...administrator, ...counsellors].forEach((m) => (m.languages || []).forEach((l) => set.add(l)));
    return [...set].sort();
  }, [administrator, counsellors]);

  const matches = (m) => {
    if (search && !m.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (expertiseFilter && !(m.expertise || []).includes(expertiseFilter)) return false;
    if (languageFilter && !(m.languages || []).includes(languageFilter)) return false;
    return true;
  };
  const visibleCounsellors = counsellors.filter(matches);
  const visibleAdmins = administrator.filter(matches);

  const resetFilters = () => { setSearch(''); setExpertiseFilter(''); setLanguageFilter(''); };

  return (
    <Box sx={{ bgcolor: '#F7F9FB', minHeight: '100vh' }}>
      <Navbar />
      <Container maxWidth="lg" sx={{ py: 6 }}>
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: 5, mt: 4 }}>
          <Typography variant="h3" fontWeight={800} sx={{ color: '#0F2942' }}>
            Our Counselling Team
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ mt: 1, fontWeight: 400 }}>
            Meet our dedicated counselling professionals who are here to listen, guide, and support you.
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 2, maxWidth: 720, mx: 'auto' }}>
            The counselling department provides a safe, confidential space for employees to discuss
            workplace and personal concerns. Every conversation is private, respected, and separate
            from incident reporting. Reach out anytime — support is always available.
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
        ) : (
          <>
            {/* Filters */}
            <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap', alignItems: 'center' }}>
              <TextField size="small" placeholder="Search by name…" value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }}
                sx={{ minWidth: 220, bgcolor: '#fff' }} />
              <TextField select size="small" label="Expertise" value={expertiseFilter}
                onChange={(e) => setExpertiseFilter(e.target.value)} sx={{ minWidth: 200, bgcolor: '#fff' }}>
                <MenuItem value="">All expertise</MenuItem>
                {allExpertise.map((e) => <MenuItem key={e} value={e}>{e}</MenuItem>)}
              </TextField>
              <TextField select size="small" label="Language" value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)} sx={{ minWidth: 160, bgcolor: '#fff' }}>
                <MenuItem value="">All languages</MenuItem>
                {allLanguages.map((l) => <MenuItem key={l} value={l}>{l}</MenuItem>)}
              </TextField>
              {(search || expertiseFilter || languageFilter) && (
                <Button size="small" onClick={resetFilters} startIcon={<Close />}>Clear</Button>
              )}
            </Box>

            {/* Section 1: Administrator */}
            <Typography variant="h5" fontWeight={700} sx={{ color: '#0F2942', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <AdminPanelSettings sx={{ color: '#1E6B7B' }} /> Counselling Administrator
            </Typography>
            {visibleAdmins.length === 0 ? (
              <Alert severity="info" sx={{ mb: 4 }}>No Counselling Administrator profile is published yet.</Alert>
            ) : (
              <Grid container spacing={3} sx={{ mb: 5 }}>
                {visibleAdmins.map((m) => (
                  <Grid item xs={12} md={6} key={m.id}>
                    <Card sx={{ borderRadius: 3, border: '2px solid #1E6B7B', height: '100%' }}>
                      <CardContent>
                        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2 }}>
                          <Avatar src={photoUrl(m.photo)} sx={{ width: 88, height: 88, bgcolor: '#0F2942', fontSize: 34 }}>
                            {m.name?.[0]}
                          </Avatar>
                          <Box>
                            <Typography variant="h5" fontWeight={700} sx={{ color: '#0F2942' }}>{m.name}</Typography>
                            <Chip label="Counselling Administrator" color="primary" size="small" />
                            {m.department && <Typography variant="body2" color="text.secondary">{m.department}</Typography>}
                          </Box>
                        </Box>
                        <InfoRow icon={<School fontSize="small" />} label="Educational Qualifications" value={m.qualifications} />
                        <InfoRow icon={<WorkHistory fontSize="small" />} label="Professional Experience" value={m.experience} />
                        {m.expertise?.length > 0 && (
                          <Box sx={{ mb: 1 }}>
                            <Typography variant="caption" color="text.secondary">Areas of Expertise</Typography>
                            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
                              {m.expertise.map((e) => <Chip key={e} size="small" label={e} sx={{ bgcolor: '#EEF4F7' }} />)}
                            </Box>
                          </Box>
                        )}
                        <InfoRow icon={<Translate fontSize="small" />} label="Languages Spoken" value={m.languages?.join(', ')} />
                        {m.bio && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{m.bio}</Typography>}
                        {m.contactEmail && (
                          <InfoRow icon={<Email fontSize="small" />} label="Official Contact" value={m.contactEmail} />
                        )}
                      </CardContent>
                      <CardActions sx={{ px: 2, pb: 2 }}>
                        <Button size="small" variant="outlined" onClick={() => setViewMember(m)}>View Full Profile</Button>
                      </CardActions>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}

            {/* Section 2: Counsellors */}
            <Typography variant="h5" fontWeight={700} sx={{ color: '#0F2942', mb: 2 }}>
              Our Counsellors ({visibleCounsellors.length})
            </Typography>
            {visibleCounsellors.length === 0 ? (
              <Alert severity="info" sx={{ mb: 4 }}>
                {counsellors.length === 0
                  ? 'No counsellor profiles have been published yet. Please check back soon.'
                  : 'No counsellors match your filters.'}
              </Alert>
            ) : (
              <Grid container spacing={3} sx={{ mb: 6 }}>
                {visibleCounsellors.map((m) => (
                  <Grid item xs={12} sm={6} md={4} key={m.id}>
                    <MemberCard member={m} onView={setViewMember} />
                  </Grid>
                ))}
              </Grid>
            )}
          </>
        )}
      </Container>
      <Footer />

      {/* View profile dialog */}
      <Dialog open={Boolean(viewMember)} onClose={() => setViewMember(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{viewMember?.name}</DialogTitle>
        <DialogContent dividers>
          {viewMember && (
            <Grid container spacing={2}>
              <Grid item xs={12} sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Avatar src={photoUrl(viewMember.photo)} sx={{ width: 80, height: 80, bgcolor: '#1E6B7B', fontSize: 30 }}>{viewMember.name?.[0]}</Avatar>
                <Box>
                  <Chip size="small" label={viewMember.role === 'coordinator' ? 'Counselling Administrator' : 'Counsellor'} color={viewMember.role === 'coordinator' ? 'primary' : 'secondary'} />
                  {viewMember.department && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{viewMember.department}</Typography>}
                </Box>
              </Grid>
              <Grid item xs={12}><InfoRow icon={<School fontSize="small" />} label="Educational Qualifications" value={viewMember.qualifications} /></Grid>
              <Grid item xs={12}><InfoRow icon={<WorkHistory fontSize="small" />} label="Professional Experience" value={viewMember.experience} /></Grid>
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary">Areas of Expertise</Typography>
                <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
                  {(viewMember.expertise || []).map((e) => <Chip key={e} size="small" label={e} />)}
                </Box>
              </Grid>
              <Grid item xs={12}><InfoRow icon={<Translate fontSize="small" />} label="Languages Spoken" value={viewMember.languages?.join(', ')} /></Grid>
              <Grid item xs={12}><InfoRow icon={<Email fontSize="small" />} label="Official Contact" value={viewMember.contactEmail} /></Grid>
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary">Biography</Typography>
                <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>{viewMember.bio || '—'}</Typography>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setViewMember(null)}>Close</Button></DialogActions>
      </Dialog>
    </Box>
  );
};

export default CounsellingTeam;
