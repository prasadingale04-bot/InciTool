import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Chip, Button, TextField, MenuItem, Dialog,
  DialogTitle, DialogContent, DialogActions, Avatar, CircularProgress,
  Alert, Switch, FormControlLabel, IconButton, Card, CardContent, CardActions,
} from '@mui/material';
import { Edit, PhotoCamera, CheckCircle, HourglassEmpty, Group, DeleteOutline } from '@mui/icons-material';
import api from '../../services/api';
import toast from 'react-hot-toast';

const photoUrl = (photo) => (photo ? `/api/counselling/team-photo/${photo}` : null);

const EMPTY_FORM = {
  department: '', qualifications: '', experience: '', expertise: '', languages: '',
  bio: '', contactEmail: '', approved: false, photo: null,
};

const TeamManagement = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMember, setEditMember] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newMember, setNewMember] = useState({ name: '', email: '', password: '', role: 'counsellor' });
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteMember, setDeleteMember] = useState(null);

  const fetchMembers = useCallback(async () => {
    try {
      const res = await api.get('/api/counselling/team/manage');
      setMembers(res.data.data.members || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load team members');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  const openEdit = (m) => {
    setEditMember(m);
    setForm({
      department: m.department || '',
      qualifications: m.qualifications || '',
      experience: m.experience || '',
      expertise: (m.expertise || []).join(', '),
      languages: (m.languages || []).join(', '),
      bio: m.bio || '',
      contactEmail: m.contactEmail || '',
      approved: !!m.approved,
      photo: m.photo || null,
    });
    setPhotoFile(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/api/counselling/team/${editMember.id}`, {
        department: form.department,
        qualifications: form.qualifications,
        experience: form.experience,
        expertise: form.expertise,
        languages: form.languages,
        bio: form.bio,
        contactEmail: form.contactEmail,
        approved: form.approved,
      });
      if (photoFile) {
        const fd = new FormData();
        fd.append('photo', photoFile);
        const res = await fetch(`/api/counselling/team/${editMember.id}/photo`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
          body: fd,
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) throw new Error(json.message || 'Photo upload failed');
      }
      toast.success('Profile saved');
      setEditMember(null);
      fetchMembers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const toggleApproved = async (m, approved) => {
    try {
      await api.put(`/api/counselling/team/${m.id}`, { approved });
      toast.success(approved ? 'Profile published' : 'Profile hidden');
      fetchMembers();
    } catch {
      toast.error('Failed to update');
    }
  };

  if (loading) return <Box sx={{ p: 3 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 0.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Group sx={{ color: '#1E6B7B' }} />
          <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942' }}>Counselling Team Profiles</Typography>
        </Box>
        <Button variant="contained" startIcon={<Edit />} onClick={() => {
          setNewMember({ name: '', email: '', password: '', role: 'counsellor' });
          setAddOpen(true);
        }}>
          Add Team Member
        </Button>
      </Box>
      <Typography variant="body2" color="text.secondary" paragraph>
        Manage the professional profiles shown on the public <strong>Our Counselling Team</strong> page.
        Only approved members are visible to employees. Use <strong>Add Team Member</strong> to create a
        new counsellor or administrator account with a profile.
      </Typography>

      {members.length === 0 ? (
        <Alert severity="info">No counsellors or coordinators found.</Alert>
      ) : (
        <Grid container spacing={2}>
          {members.map((m) => (
            <Grid item xs={12} sm={6} md={4} key={m.id}>
              <Card variant="outlined" sx={{ borderRadius: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ pb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar src={photoUrl(m.photo)} sx={{ width: 52, height: 52, bgcolor: '#1E6B7B' }}>{m.name?.[0]}</Avatar>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={700} noWrap>{m.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {m.role === 'coordinator' ? 'Counselling Administrator' : 'Counsellor'}
                      </Typography>
                    </Box>
                    {m.approved
                      ? <Chip size="small" color="success" icon={<CheckCircle />} label="Published" />
                      : <Chip size="small" color="warning" icon={<HourglassEmpty />} label="Pending" />}
                  </Box>
                  {(m.qualifications || m.experience) && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }} noWrap>
                      {[m.qualifications, m.experience].filter(Boolean).join(' · ')}
                    </Typography>
                  )}
                </CardContent>
                <CardActions sx={{ px: 2, pb: 1.5, gap: 0.5, mt: 'auto' }}>
                  <FormControlLabel
                    control={
                      <Switch size="small" checked={!!m.approved}
                        onChange={(e) => toggleApproved(m, e.target.checked)} />
                    }
                    label={<Typography variant="caption">Publish</Typography>}
                  />
                  <Box sx={{ flexGrow: 1 }} />
                  <IconButton size="small" onClick={() => openEdit(m)} title="Edit profile"><Edit fontSize="small" /></IconButton>
                  {m.role === 'counsellor' && (
                    <IconButton size="small" color="error" onClick={() => setDeleteMember(m)} title="Delete profile">
                      <DeleteOutline fontSize="small" />
                    </IconButton>
                  )}
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Add Team Member dialog — creates a new account, then opens profile editor */}
      <Dialog open={addOpen} onClose={() => !creating && setAddOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Add New Team Member</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Creates a new sign-in account. Next you'll fill in their public profile details.
          </Typography>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField fullWidth size="small" label="Full Name" required value={newMember.name}
                onChange={(e) => setNewMember({ ...newMember, name: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth size="small" label="Email" required type="email" value={newMember.email}
                onChange={(e) => setNewMember({ ...newMember, email: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={7}>
              <TextField fullWidth size="small" label="Temporary Password" required type="password" value={newMember.password}
                onChange={(e) => setNewMember({ ...newMember, password: e.target.value })}
                helperText="Min. 8 characters — share with the member securely." />
            </Grid>
            <Grid item xs={12} sm={5}>
              <TextField select fullWidth size="small" label="Role" value={newMember.role}
                onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}>
                <MenuItem value="counsellor">Counsellor</MenuItem>
                <MenuItem value="coordinator">Counselling Administrator</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)} disabled={creating}>Cancel</Button>
          <Button variant="contained" disabled={creating || !newMember.name || !newMember.email || newMember.password.length < 8}
            onClick={async () => {
              setCreating(true);
              try {
                const res = await api.post('/api/counselling/team', newMember);
                const created = res.data.data.member;
                toast.success(`${created.name} added — now complete their profile`);
                setAddOpen(false);
                fetchMembers();
                openEdit(created);
              } catch (err) {
                toast.error(err.response?.data?.message || 'Failed to create team member');
              } finally {
                setCreating(false);
              }
            }}>
            {creating ? 'Creating…' : 'Create & Add Profile'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete profile confirmation */}
      <Dialog open={Boolean(deleteMember)} onClose={() => setDeleteMember(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Profile?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This permanently deletes <strong>{deleteMember?.name}</strong> — their profile, photo and
            sign-in account will be completely removed. They will no longer appear on the Counselling
            Team page or be able to log in. This cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteMember(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={async () => {
            try {
              await api.delete(`/api/counselling/team/${deleteMember.id}/profile`);
              toast.success('Team member deleted');
              setDeleteMember(null);
              fetchMembers();
            } catch (err) {
              toast.error(err.response?.data?.message || 'Failed to delete profile');
            }
          }}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={Boolean(editMember)} onClose={() => !saving && setEditMember(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Edit Profile — {editMember?.name}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Department" value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Qualifications" value={form.qualifications}
                onChange={(e) => setForm({ ...form, qualifications: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Experience" value={form.experience}
                onChange={(e) => setForm({ ...form, experience: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Official Contact Email (optional)" value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth size="small" label="Areas of Expertise (comma separated)" value={form.expertise}
                onChange={(e) => setForm({ ...form, expertise: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth size="small" label="Languages (comma separated)" value={form.languages}
                onChange={(e) => setForm({ ...form, languages: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth multiline minRows={3} label="Professional Biography" value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <Button component="label" variant="outlined" size="small" startIcon={<PhotoCamera />}>
                {photoFile ? photoFile.name : 'Upload Photo'}
                <input hidden type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
              </Button>
              {form.photo && !photoFile && (
                <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>Current photo will be kept unless you upload a new one.</Typography>
              )}
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={<Switch checked={form.approved} onChange={(e) => setForm({ ...form, approved: e.target.checked })} />}
                label="Publish on Counselling Team page" />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditMember(null)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save Profile'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TeamManagement;
