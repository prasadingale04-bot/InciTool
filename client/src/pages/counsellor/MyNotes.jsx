import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, Chip, Button, TextField, MenuItem,
  CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  IconButton, Tooltip, Tabs, Tab, List, ListItem, ListItemText, Divider,
  FormControlLabel, Checkbox, InputAdornment, Pagination,
} from '@mui/material';
import {
  StickyNote2, Gavel, Favorite, Lock, Search, Add, Edit, DeleteOutline,
  GridView, ViewList, History,
} from '@mui/icons-material';
import { format, formatDistanceToNow } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';

const CASE_NOTE_TYPES = [
  ['initial_observation', 'Initial Observation'], ['investigation_update', 'Investigation Update'],
  ['interview_notes', 'Interview Notes'], ['evidence_review', 'Evidence Review'],
  ['important_information', 'Important Information'], ['follow_up', 'Follow-up Notes'], ['other', 'Other'],
];
const typeLabel = (t) => CASE_NOTE_TYPES.find(([v]) => v === t)?.[1] || t;

const SESSION_MODES = [
  ['in_person', 'In-person'], ['video_call', 'Video Call'],
  ['audio_call', 'Audio Call'], ['chat', 'Chat'],
];
const modeLabel = (m) => SESSION_MODES.find(([v]) => v === m)?.[1] || m;

const THEME = {
  case: { color: '#0F2942', bg: 'rgba(15,41,66,0.08)', icon: <Gavel fontSize="small" /> },
  counselling: { color: '#6B21A8', bg: 'rgba(107,33,168,0.08)', icon: <Favorite fontSize="small" /> },
};

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
    <Box sx={{ color: color || '#1E6B7B', display: 'flex' }}>{icon}</Box>
    <Box>
      <Typography variant="h6" fontWeight={700} sx={{ color: '#0F2942' }}>{value ?? 0}</Typography>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
    </Box>
  </Paper>
);

const emptyCaseForm = {
  title: '', caseId: '', noteDate: '', noteType: 'other', description: '',
  keyObservations: '', importantPoints: '', furtherActionRequired: '', tags: '', status: 'saved',
};
const emptyCForm = {
  title: '', appointmentId: '', sessionDate: '', sessionMode: 'in_person',
  reasonForCounselling: '', employeeConcerns: '', discussionSummary: '',
  counsellorObservations: '', guidanceProvided: '', importantPoints: '',
  followUpRequired: false, nextFollowUpDate: '', additionalRemarks: '', tags: '', status: 'saved',
};

const MyNotes = () => {
  const [tab, setTab] = useState(0); // 0 case, 1 counselling
  const type = tab === 0 ? 'case' : 'counselling';
  const theme = THEME[type];

  const [summary, setSummary] = useState(null);
  const [meta, setMeta] = useState({ cases: [], appointments: [] });
  const [notes, setNotes] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [noteType, setNoteType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('newest');
  const [layout, setLayout] = useState('list');

  const [editor, setEditor] = useState(null); // {mode:'create'|'edit', id?, form}
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);

  const fetchMeta = useCallback(async () => {
    try {
      const res = await api.get('/api/notes/meta');
      setMeta(res.data.data);
    } catch { /* non-fatal */ }
  }, []);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await api.get('/api/notes/summary');
      setSummary(res.data.data);
    } catch { /* non-fatal */ }
  }, []);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const params = { type, page, limit: 12, sort };
      if (q) params.q = q;
      if (status) params.status = status;
      if (type === 'case' && noteType) params.noteType = noteType;
      if (from) params.from = from;
      if (to) params.to = to;
      const res = await api.get('/api/notes', { params });
      setNotes(res.data.data.notes || []);
      setTotal(res.data.data.total || 0);
      setPages(res.data.data.pages || 1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  }, [type, page, q, status, noteType, from, to, sort]);

  useEffect(() => { fetchMeta(); fetchSummary(); }, [fetchMeta, fetchSummary]);
  useEffect(() => { fetchNotes(); }, [fetchNotes]);

  useEffect(() => { setPage(1); setQ(''); setStatus(''); setNoteType(''); setFrom(''); setTo(''); }, [tab]);

  const openCreate = () => {
    setEditor({
      mode: 'create',
      form: type === 'case' ? { ...emptyCaseForm } : { ...emptyCForm },
    });
  };

  const openEdit = async (note) => {
    try {
      const res = await api.get(`/api/notes/${note._id}`);
      const n = res.data.data.note;
      const form = type === 'case' ? {
        title: n.title, caseId: n.caseId || '', noteDate: n.noteDate?.slice(0, 10) || '',
        noteType: n.noteType || 'other', description: n.description || '',
        keyObservations: n.keyObservations || '', importantPoints: n.importantPoints || '',
        furtherActionRequired: n.furtherActionRequired || '', tags: (n.tags || []).join(', '), status: n.status,
      } : {
        title: n.title, appointmentId: n.appointmentId || '', sessionDate: n.sessionDate?.slice(0, 10) || '',
        sessionMode: n.sessionMode || 'in_person', reasonForCounselling: n.reasonForCounselling || '',
        employeeConcerns: n.employeeConcerns || '', discussionSummary: n.discussionSummary || '',
        counsellorObservations: n.counsellorObservations || '', guidanceProvided: n.guidanceProvided || '',
        importantPoints: n.importantPoints || '', followUpRequired: n.followUpRequired,
        nextFollowUpDate: n.nextFollowUpDate?.slice(0, 10) || '', additionalRemarks: n.additionalRemarks || '',
        tags: (n.tags || []).join(', '), status: n.status,
      };
      setEditor({ mode: 'edit', id: n._id, form });
    } catch { toast.error('Failed to load note'); }
  };

  const openDetail = async (note) => {
    try {
      const res = await api.get(`/api/notes/${note._id}`);
      setDetail({ note: res.data.data.note, revisions: res.data.data.revisions || [] });
    } catch { toast.error('Failed to load note'); }
  };

  const saveNote = async () => {
    const f = editor.form;
    if (!f.title?.trim()) { toast.error('Title is required'); return; }
    if (type === 'case' && !f.caseId) { toast.error('Select a case'); return; }
    if (type === 'counselling' && !f.appointmentId) { toast.error('Select a session'); return; }
    setBusy(true);
    try {
      const payload = {
        type, title: f.title, noteDate: f.noteDate || undefined, status: f.status,
        tags: f.tags, importantPoints: f.importantPoints,
      };
      if (type === 'case') {
        Object.assign(payload, {
          caseId: f.caseId, noteType: f.noteType, description: f.description,
          keyObservations: f.keyObservations, furtherActionRequired: f.furtherActionRequired,
        });
      } else {
        Object.assign(payload, {
          appointmentId: f.appointmentId, sessionDate: f.sessionDate || undefined,
          sessionMode: f.sessionMode, reasonForCounselling: f.reasonForCounselling,
          employeeConcerns: f.employeeConcerns, discussionSummary: f.discussionSummary,
          counsellorObservations: f.counsellorObservations, guidanceProvided: f.guidanceProvided,
          followUpRequired: f.followUpRequired, nextFollowUpDate: f.nextFollowUpDate || null,
          additionalRemarks: f.additionalRemarks,
        });
      }
      if (editor.mode === 'create') {
        await api.post('/api/notes', payload);
        toast.success('Note created');
      } else {
        await api.patch(`/api/notes/${editor.id}`, payload);
        toast.success('Note updated');
      }
      setEditor(null);
      fetchNotes(); fetchSummary();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally { setBusy(false); }
  };

  const deleteNote = async (note) => {
    if (!window.confirm(`Delete note "${note.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/notes/${note._id}`);
      toast.success('Note deleted');
      fetchNotes(); fetchSummary();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const selectedAppt = meta.appointments.find((a) => a._id === editor?.form?.appointmentId);

  const renderEditorFields = () => {
    const f = editor.form;
    const set = (k, v) => setEditor({ ...editor, form: { ...f, [k]: v } });
    return (
      <Grid container spacing={2} sx={{ mt: 0.5 }}>
        <Grid item xs={12}>
          <TextField fullWidth required size="small" label="Note Title *" value={f.title} onChange={(e) => set('title', e.target.value)} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth size="small" type="date" label="Note Date" InputLabelProps={{ shrink: true }} value={f.noteDate || f.sessionDate || ''} onChange={(e) => set(type === 'case' ? 'noteDate' : 'sessionDate', e.target.value)} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField select fullWidth size="small" label="Status" value={f.status} onChange={(e) => set('status', e.target.value)}>
            <MenuItem value="saved">Saved</MenuItem>
            <MenuItem value="draft">Draft</MenuItem>
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth size="small" label="Tags (comma separated)" value={f.tags} onChange={(e) => set('tags', e.target.value)} />
        </Grid>

        {type === 'case' ? (
          <>
            <Grid item xs={12} sm={6}>
              <TextField select fullWidth required size="small" label="Case *" value={f.caseId} onChange={(e) => {
                const c = meta.cases.find((x) => x._id === e.target.value);
                setEditor({ ...editor, form: { ...f, caseId: e.target.value, caseCategory: c?.category || '' } });
              }}>
                <MenuItem value="">Select assigned case…</MenuItem>
                {meta.cases.map((c) => <MenuItem key={c._id} value={c._id}>{c.caseNumber} — {c.title || c.category || ''}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Case Category" value={meta.cases.find((c) => c._id === f.caseId)?.category || ''} disabled />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select fullWidth size="small" label="Note Type" value={f.noteType} onChange={(e) => set('noteType', e.target.value)}>
                {CASE_NOTE_TYPES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={3} size="small" label="Note Description" value={f.description} onChange={(e) => set('description', e.target.value)} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Key Observations" value={f.keyObservations} onChange={(e) => set('keyObservations', e.target.value)} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Important Points" value={f.importantPoints} onChange={(e) => set('importantPoints', e.target.value)} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Further Action Required" value={f.furtherActionRequired} onChange={(e) => set('furtherActionRequired', e.target.value)} /></Grid>
          </>
        ) : (
          <>
            <Grid item xs={12}>
              <Alert severity="warning" icon={<Lock />} sx={{ fontSize: 12 }}>
                Counselling notes are strictly confidential — visible only to you. Content is encrypted at rest.
              </Alert>
            </Grid>
            <Grid item xs={12} sm={8}>
              <TextField select fullWidth required size="small" label="Employee / Session *" value={f.appointmentId} onChange={(e) => {
                const a = meta.appointments.find((x) => x._id === e.target.value);
                setEditor({ ...editor, form: { ...f, appointmentId: e.target.value, sessionDate: a?.sessionDate?.slice(0, 10) || f.sessionDate, sessionMode: a?.sessionMode || f.sessionMode } });
              }}>
                <MenuItem value="">Select session…</MenuItem>
                {meta.appointments.map((a) => (
                  <MenuItem key={a._id} value={a._id}>
                    {a.employeeName} — {a.appointmentId} ({a.status})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField select fullWidth size="small" label="Session Mode" value={f.sessionMode} onChange={(e) => set('sessionMode', e.target.value)}>
                {SESSION_MODES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
              </TextField>
            </Grid>
            {selectedAppt && (
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary">
                  Employee: <strong>{selectedAppt.employeeName}</strong>
                  {selectedAppt.employeeRef ? ` (${selectedAppt.employeeRef})` : ''} · Session: {selectedAppt.appointmentId} · Date: {selectedAppt.sessionDate ? format(new Date(selectedAppt.sessionDate), 'MMM dd, yyyy') : '—'}
                </Typography>
              </Grid>
            )}
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Reason for Counselling" value={f.reasonForCounselling} onChange={(e) => set('reasonForCounselling', e.target.value)} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Employee Concerns" value={f.employeeConcerns} onChange={(e) => set('employeeConcerns', e.target.value)} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={3} size="small" label="Discussion Summary" value={f.discussionSummary} onChange={(e) => set('discussionSummary', e.target.value)} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Counsellor Observations" value={f.counsellorObservations} onChange={(e) => set('counsellorObservations', e.target.value)} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Guidance / Support Provided" value={f.guidanceProvided} onChange={(e) => set('guidanceProvided', e.target.value)} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Important Points" value={f.importantPoints} onChange={(e) => set('importantPoints', e.target.value)} /></Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Checkbox checked={f.followUpRequired} onChange={(e) => set('followUpRequired', e.target.checked)} size="small" />} label="Follow-up Required" />
            </Grid>
            {f.followUpRequired && (
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" type="date" label="Next Follow-up Date" InputLabelProps={{ shrink: true }} value={f.nextFollowUpDate} onChange={(e) => set('nextFollowUpDate', e.target.value)} />
              </Grid>
            )}
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Additional Remarks" value={f.additionalRemarks} onChange={(e) => set('additionalRemarks', e.target.value)} /></Grid>
          </>
        )}
      </Grid>
    );
  };

  const noteSubtitle = (n) => type === 'case'
    ? `${n.caseNumber || 'No case'} · ${typeLabel(n.noteType)}`
    : `${n.employeeName || 'Employee'} · ${n.appointmentRef || ''} · ${modeLabel(n.sessionMode)}`;

  const renderNoteCard = (n) => (
    <Paper key={n._id} sx={{ p: 2, height: '100%', cursor: 'pointer', borderLeft: `4px solid ${theme.color}`, '&:hover': { boxShadow: 3 } }}
      onClick={() => openDetail(n)}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 0.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Box sx={{ color: theme.color, display: 'flex' }}>{theme.icon}</Box>
          <Typography variant="body2" fontWeight={700} noWrap>{n.title}</Typography>
        </Box>
        <Chip size="small" label={n.status === 'draft' ? 'Draft' : 'Saved'}
          color={n.status === 'draft' ? 'warning' : 'success'} variant="outlined" sx={{ flexShrink: 0 }} />
      </Box>
      <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>{noteSubtitle(n)}</Typography>
      {n.tags?.length > 0 && (
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 0.5 }}>
          {n.tags.slice(0, 3).map((t) => <Chip key={t} size="small" label={`#${t}`} variant="outlined" />)}
        </Box>
      )}
      <Typography variant="caption" color="text.secondary">
        {format(new Date(n.noteDate || n.createdAt), 'MMM dd, yyyy')} · Updated {formatDistanceToNow(new Date(n.updatedAt), { addSuffix: true })}
      </Typography>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }} onClick={(e) => e.stopPropagation()}>
        <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(n)}><Edit fontSize="small" /></IconButton></Tooltip>
        <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => deleteNote(n)}><DeleteOutline fontSize="small" /></IconButton></Tooltip>
      </Box>
    </Paper>
  );

  const renderNoteRow = (n) => (
    <Paper key={n._id} sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 2, p: 1.5, cursor: 'pointer', borderLeft: `4px solid ${theme.color}`, '&:hover': { boxShadow: 2 } }}
      onClick={() => openDetail(n)}>
      <Box sx={{ color: theme.color, display: 'flex' }}>{theme.icon}</Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="body2" fontWeight={700} noWrap>{n.title}</Typography>
        <Typography variant="caption" color="text.secondary" noWrap display="block">
          {noteSubtitle(n)} · {format(new Date(n.noteDate || n.createdAt), 'MMM dd, yyyy')} · {n.revisionCount} revision{n.revisionCount === 1 ? '' : 's'}
        </Typography>
      </Box>
      <Chip size="small" label={type === 'case' ? typeLabel(n.noteType) : modeLabel(n.sessionMode)} variant="outlined" />
      <Chip size="small" label={n.status === 'draft' ? 'Draft' : 'Saved'} color={n.status === 'draft' ? 'warning' : 'success'} variant="outlined" />
      <Box onClick={(e) => e.stopPropagation()}>
        <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(n)}><Edit fontSize="small" /></IconButton></Tooltip>
        <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => deleteNote(n)}><DeleteOutline fontSize="small" /></IconButton></Tooltip>
      </Box>
    </Paper>
  );

  const Field = ({ label, value }) => value ? (
    <Box sx={{ mb: 1.5 }}>
      <Typography variant="caption" color="text.secondary" fontWeight={700}>{label}</Typography>
      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{value}</Typography>
    </Box>
  ) : null;

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942', mb: 0.5 }}>My Notes</Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Your private workspace for case documentation and confidential counselling notes.
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard icon={<Gavel />} label="Case Notes" value={summary?.caseNotes} color="#0F2942" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<Favorite />} label="Counselling Notes" value={summary?.counsellingNotes} color="#6B21A8" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<History />} label="Recently Updated" value={summary?.recentlyUpdated} color="#1B6B4A" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<Edit />} label="Draft Notes" value={summary?.drafts} color="#9A5B13" /></Grid>
      </Grid>

      <Paper sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ px: 2, borderBottom: '1px solid #DCE4EC' }}>
          <Tab icon={<Gavel fontSize="small" />} iconPosition="start" label="Case Notes" />
          <Tab icon={<Lock fontSize="small" />} iconPosition="start" label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              Counselling Notes <Lock sx={{ fontSize: 13, color: '#6B21A8' }} />
            </Box>
          } />
        </Tabs>
        <Box sx={{ p: 2.5 }}>
          {/* Toolbar */}
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center', mb: 2 }}>
            <TextField size="small" placeholder={type === 'case' ? 'Search title, tags, case…' : 'Search title, employee, tags…'}
              value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
              sx={{ flexGrow: 1, minWidth: 200 }} />
            <TextField select size="small" label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} sx={{ minWidth: 120 }}>
              <MenuItem value="">All</MenuItem>
              <MenuItem value="saved">Saved</MenuItem>
              <MenuItem value="draft">Draft</MenuItem>
            </TextField>
            {type === 'case' && (
              <TextField select size="small" label="Note Type" value={noteType} onChange={(e) => { setNoteType(e.target.value); setPage(1); }} sx={{ minWidth: 170 }}>
                <MenuItem value="">All Types</MenuItem>
                {CASE_NOTE_TYPES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
              </TextField>
            )}
            <TextField size="small" type="date" label="From" InputLabelProps={{ shrink: true }} value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
            <TextField size="small" type="date" label="To" InputLabelProps={{ shrink: true }} value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
            <TextField select size="small" label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} sx={{ minWidth: 140 }}>
              <MenuItem value="newest">Newest</MenuItem>
              <MenuItem value="oldest">Oldest</MenuItem>
              <MenuItem value="updated">Recently updated</MenuItem>
              <MenuItem value="title_asc">Title A–Z</MenuItem>
            </TextField>
            <Tooltip title="Grid view"><IconButton onClick={() => setLayout('grid')} color={layout === 'grid' ? 'primary' : 'default'}><GridView /></IconButton></Tooltip>
            <Tooltip title="List view"><IconButton onClick={() => setLayout('list')} color={layout === 'list' ? 'primary' : 'default'}><ViewList /></IconButton></Tooltip>
            <Button variant="contained" startIcon={<Add />} onClick={openCreate}
              sx={{ bgcolor: theme.color, '&:hover': { bgcolor: theme.color, filter: 'brightness(1.15)' } }}>
              New {type === 'case' ? 'Case' : 'Counselling'} Note
            </Button>
          </Box>

          {type === 'counselling' && (
            <Alert severity="info" icon={<Lock />} sx={{ mb: 2, fontSize: 12 }}>
              These notes are encrypted and visible only to you — not to management, employees, or the Counselling Administrator.
            </Alert>
          )}

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
          ) : notes.length === 0 ? (
            <Paper sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
              <StickyNote2 sx={{ fontSize: 48, opacity: 0.3, mb: 1 }} />
              <Typography variant="body2">No {type === 'case' ? 'case' : 'counselling'} notes yet. Click "New Note" to create one.</Typography>
            </Paper>
          ) : layout === 'grid' ? (
            <Grid container spacing={2}>
              {notes.map((n) => <Grid item xs={12} sm={6} lg={4} key={n._id}>{renderNoteCard(n)}</Grid>)}
            </Grid>
          ) : (
            <Paper sx={{ p: 1 }}>{notes.map(renderNoteRow)}</Paper>
          )}

          {pages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
              <Pagination count={pages} page={page} onChange={(e, v) => setPage(v)} color="primary" />
            </Box>
          )}
        </Box>
      </Paper>

      {/* Create / Edit dialog */}
      <Dialog open={Boolean(editor)} onClose={() => !busy && setEditor(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editor?.mode === 'create' ? 'New' : 'Edit'} {type === 'case' ? 'Case' : 'Counselling'} Note
        </DialogTitle>
        <DialogContent dividers>{editor && renderEditorFields()}</DialogContent>
        <DialogActions>
          <Button onClick={() => setEditor(null)} disabled={busy}>Cancel</Button>
          {editor?.mode === 'create' && (
            <Button variant="outlined" onClick={() => { setEditor({ ...editor, form: { ...editor.form, status: 'draft' } }); }} disabled={busy}>
              Save as Draft
            </Button>
          )}
          <Button variant="contained" onClick={saveNote} disabled={busy}
            sx={{ bgcolor: theme.color, '&:hover': { bgcolor: theme.color, filter: 'brightness(1.15)' } }}>
            {busy ? 'Saving…' : editor?.mode === 'create' ? 'Create Note' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Detail dialog */}
      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          {detail && <Box sx={{ color: theme.color, display: 'flex' }}>{theme.icon}</Box>}
          {detail?.note.title}
          <Chip size="small" label={detail?.note.status === 'draft' ? 'Draft' : 'Saved'}
            color={detail?.note.status === 'draft' ? 'warning' : 'success'} variant="outlined" sx={{ ml: 1 }} />
        </DialogTitle>
        <DialogContent dividers>
          {detail && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                  {type === 'case'
                    ? <>Case: <strong>{detail.note.caseNumber}</strong> · Type: {typeLabel(detail.note.noteType)} · Category: {detail.note.caseCategory || '—'}</>
                    : <>Employee: <strong>{detail.note.employeeName}</strong> · Session: {detail.note.appointmentRef} · Mode: {modeLabel(detail.note.sessionMode)}</>}
                  {' '}· {format(new Date(detail.note.noteDate || detail.note.createdAt), 'MMM dd, yyyy')}
                  {detail.note.followUpRequired && detail.note.nextFollowUpDate && ` · Follow-up: ${format(new Date(detail.note.nextFollowUpDate), 'MMM dd, yyyy')}`}
                </Typography>

                {type === 'case' ? (
                  <>
                    <Field label="Description" value={detail.note.description} />
                    <Field label="Key Observations" value={detail.note.keyObservations} />
                    <Field label="Important Points" value={detail.note.importantPoints} />
                    <Field label="Further Action Required" value={detail.note.furtherActionRequired} />
                  </>
                ) : (
                  <>
                    <Field label="Reason for Counselling" value={detail.note.reasonForCounselling} />
                    <Field label="Employee Concerns" value={detail.note.employeeConcerns} />
                    <Field label="Discussion Summary" value={detail.note.discussionSummary} />
                    <Field label="Counsellor Observations" value={detail.note.counsellorObservations} />
                    <Field label="Guidance / Support Provided" value={detail.note.guidanceProvided} />
                    <Field label="Important Points" value={detail.note.importantPoints} />
                    <Field label="Additional Remarks" value={detail.note.additionalRemarks} />
                  </>
                )}
                {detail.note.tags?.length > 0 && (
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    {detail.note.tags.map((t) => <Chip key={t} size="small" label={`#${t}`} variant="outlined" />)}
                  </Box>
                )}
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <History fontSize="small" /> Revision History ({detail.revisions.length})
                </Typography>
                {detail.revisions.length === 0 ? (
                  <Typography variant="caption" color="text.secondary">No revisions yet.</Typography>
                ) : (
                  <List dense disablePadding sx={{ maxHeight: 380, overflow: 'auto' }}>
                    {detail.revisions.map((r, i) => (
                      <ListItem key={i} disableGutters>
                        <ListItemText
                          primary={r.discussionSummary || r.description || r.keyObservations
                            ? `${(r.discussionSummary || r.description || r.keyObservations).slice(0, 60)}…`
                            : 'Content update'}
                          secondary={`${r.actorName || 'You'} · ${formatDistanceToNow(new Date(r.at), { addSuffix: true })}`} />
                      </ListItem>
                    ))}
                  </List>
                )}
                <Divider sx={{ my: 1.5 }} />
                <Typography variant="caption" color="text.secondary">
                  Created {formatDistanceToNow(new Date(detail.note.createdAt), { addSuffix: true })} · Last modified {formatDistanceToNow(new Date(detail.note.updatedAt), { addSuffix: true })}
                </Typography>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          {detail && (
            <>
              <Button color="error" startIcon={<DeleteOutline />} onClick={() => { const n = detail.note; setDetail(null); deleteNote(n); }}>Delete</Button>
              <Button variant="outlined" startIcon={<Edit />} onClick={() => { const n = detail.note; setDetail(null); openEdit(n); }}>Edit</Button>
            </>
          )}
          <Button onClick={() => setDetail(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MyNotes;
