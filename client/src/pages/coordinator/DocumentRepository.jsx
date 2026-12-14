import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box, Typography, Paper, Grid, Chip, Button, TextField, MenuItem,
  CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  IconButton, Tooltip, List, ListItem, ListItemIcon, ListItemText, ListItemButton, Divider,
  FormControlLabel, Checkbox, InputAdornment, Badge, Collapse,
} from '@mui/material';
import {
  Folder as FolderIcon, FolderOpen, InsertDriveFile, PictureAsPdf,
  Description, TableChart, Slideshow, Image, Article, Upload, Search,
  DeleteOutline, Edit, Download, Visibility, RestoreFromTrash, Star,
  StarBorder, Add, Refresh, ViewList, GridView, Close,
  CreateNewFolder, DriveFileRenameOutline, History, ExpandMore, ExpandLess,
} from '@mui/icons-material';
import { format, formatDistanceToNow } from 'date-fns';
import api from '../../services/api';
import toast from 'react-hot-toast';

const CATEGORIES = [
  ['company_policies', 'Company Policies'], ['hr_documents', 'HR Documents'],
  ['legal_documents', 'Legal Documents'], ['compliance_documents', 'Compliance Documents'],
  ['safety_documents', 'Safety Documents'], ['training_materials', 'Training Materials'],
  ['meeting_documents', 'Meeting Documents'], ['reports', 'Reports'],
  ['administrative_documents', 'Administrative Documents'], ['financial_documents', 'Financial Documents'],
  ['agreements_contracts', 'Agreements & Contracts'], ['other_documents', 'Other Documents'],
];
const catLabel = (c) => CATEGORIES.find(([v]) => v === c)?.[1] || c;

const fileIcon = (mime, name = '') => {
  const n = (name || '').toLowerCase();
  if (mime === 'application/pdf' || n.endsWith('.pdf')) return <PictureAsPdf color="error" />;
  if (n.endsWith('.xls') || n.endsWith('.xlsx') || n.endsWith('.csv')) return <TableChart color="success" />;
  if (n.endsWith('.ppt') || n.endsWith('.pptx')) return <Slideshow color="warning" />;
  if (n.endsWith('.jpg') || n.endsWith('.jpeg') || n.endsWith('.png')) return <Image color="info" />;
  if (n.endsWith('.doc') || n.endsWith('.docx') || n.endsWith('.txt')) return <Article color="primary" />;
  return <Description color="action" />;
};

const fmtSize = (b) => {
  if (!b) return '—';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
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

const EmptyState = ({ text }) => (
  <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
    <FolderOpen sx={{ fontSize: 48, opacity: 0.3, mb: 1 }} />
    <Typography variant="body2">{text}</Typography>
  </Box>
);

const DocumentRepository = () => {
  const [summary, setSummary] = useState(null);
  const [folders, setFolders] = useState([]);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState('all'); // all | folder:<id> | root | favorites | recycle
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [layout, setLayout] = useState('grid');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadForm, setUploadForm] = useState({ title: '', description: '', category: 'other_documents', folderId: '', tags: '' });
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [detail, setDetail] = useState(null);
  const [versionFile, setVersionFile] = useState(null);
  const [folderDialog, setFolderDialog] = useState({ open: false, id: null, name: '', parentId: null, category: 'other_documents' });
  const [busy, setBusy] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState({});

  const authHeader = useCallback(() => {
    const t = localStorage.getItem('token');
    return { Authorization: `Bearer ${t}` };
  }, []);

  // ---- data fetching ----
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (view === 'recycle') params.deleted = 'true';
      else if (view === 'favorites') params.favorite = 'true';
      else if (view === 'root') params.folderId = 'root';
      else if (view.startsWith('folder:')) params.folderId = view.slice(7);
      if (q) params.q = q;
      if (category) params.category = category;
      if (sort) params.sort = sort;
      const [sumRes, folRes, docRes] = await Promise.all([
        api.get('/api/documents/summary'),
        api.get('/api/documents/folders'),
        api.get('/api/documents', { params }),
      ]);
      setSummary(sumRes.data.data);
      setFolders(folRes.data.data.folders || []);
      setDocs(docRes.data.data.documents || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [view, q, category, sort]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ---- folder tree ----
  const folderTree = useMemo(() => {
    const map = {};
    folders.forEach((f) => { map[f._id] = { ...f, children: [] }; });
    const roots = [];
    folders.forEach((f) => {
      if (f.parentId && map[f.parentId]) map[f.parentId].children.push(map[f._id]);
      else roots.push(map[f._id]);
    });
    return roots;
  }, [folders]);

  const docCountInFolder = (fid) => docs.filter((d) => d.folderId === fid).length;

  // ---- actions ----
  const uploadViaFetch = async (url, fd) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: authHeader(),
      body: fd,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Upload failed');
    return json;
  };

  const handleUpload = async () => {
    if (!uploadFile) { toast.error('Please choose a file'); return; }
    if (!uploadForm.title.trim()) { toast.error('Title is required'); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      Object.entries(uploadForm).forEach(([k, v]) => { if (v) fd.append(k, v); });
      await uploadViaFetch('/api/documents', fd);
      toast.success('Document uploaded');
      setUploadOpen(false);
      setUploadFile(null);
      setUploadForm({ title: '', description: '', category: 'other_documents', folderId: view.startsWith('folder:') ? view.slice(7) : '', tags: '' });
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally { setBusy(false); }
  };

  const openEdit = async (doc) => {
    try {
      const res = await api.get(`/api/documents/${doc._id}`);
      const d = res.data.data.document;
      setEditing(doc._id);
      setEditForm({
        title: d.title, description: d.description, category: d.category,
        folderId: d.folderId || '',
        tags: (d.tags || []).join(', '), isFavorite: d.isFavorite,
      });
    } catch { toast.error('Failed to load document'); }
  };

  const saveEdit = async () => {
    setBusy(true);
    try {
      await api.patch(`/api/documents/${editing}`, {
        title: editForm.title, description: editForm.description, category: editForm.category,
        folderId: editForm.folderId || null,
        tags: editForm.tags, isFavorite: editForm.isFavorite,
      });
      toast.success('Document updated');
      setEditing(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally { setBusy(false); }
  };

  const openDetail = async (doc) => {
    try {
      const res = await api.get(`/api/documents/${doc._id}`);
      setDetail(res.data.data.document);
    } catch { toast.error('Failed to load document'); }
  };

  const downloadFile = async (doc, preview = false) => {
    try {
      const res = await api.get(`/api/documents/${doc._id}/${preview ? 'preview' : 'download'}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.file?.originalName || 'document';
      if (preview) { a.target = '_blank'; a.download = ''; }
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch { toast.error('Download failed'); }
  };

  const addVersion = async () => {
    if (!versionFile || !detail) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', versionFile);
      const res = await uploadViaFetch(`/api/documents/${detail._id}/versions`, fd);
      setDetail(res.data.document);
      setVersionFile(null);
      toast.success('New version uploaded');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Version upload failed');
    } finally { setBusy(false); }
  };

  const deleteDoc = async (doc) => {
    if (!window.confirm(`Move "${doc.title}" to the recycle bin?`)) return;
    try {
      await api.delete(`/api/documents/${doc._id}`);
      toast.success('Moved to recycle bin');
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const restoreDoc = async (doc) => {
    try {
      await api.post(`/api/documents/${doc._id}/restore`);
      toast.success('Document restored');
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Restore failed'); }
  };

  const purgeDoc = async (doc) => {
    if (!window.confirm(`Permanently delete "${doc.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/documents/${doc._id}/permanent`);
      toast.success('Permanently deleted');
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const toggleFavorite = async (doc) => {
    try {
      await api.patch(`/api/documents/${doc._id}`, { isFavorite: !doc.isFavorite });
      fetchAll();
    } catch { /* silent */ }
  };

  const saveFolder = async () => {
    if (!folderDialog.name.trim()) { toast.error('Folder name required'); return; }
    setBusy(true);
    try {
      if (folderDialog.id) {
        await api.patch(`/api/documents/folders/${folderDialog.id}`, {
          name: folderDialog.name, category: folderDialog.category,
          parentId: folderDialog.parentId,
        });
        toast.success('Folder updated');
      } else {
        await api.post('/api/documents/folders', {
          name: folderDialog.name, parentId: folderDialog.parentId, category: folderDialog.category,
        });
        toast.success('Folder created');
      }
      setFolderDialog({ open: false, id: null, name: '', parentId: null, category: 'other_documents' });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Folder save failed');
    } finally { setBusy(false); }
  };

  const deleteFolder = async (f) => {
    if (!window.confirm(`Delete folder "${f.name}"? Documents inside move to root.`)) return;
    try {
      await api.delete(`/api/documents/folders/${f._id}`);
      toast.success('Folder deleted');
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  // ---- render helpers ----
  const renderFolderNode = (f, depth = 0) => {
    const selected = view === `folder:${f._id}`;
    const open = expandedFolders[f._id];
    const count = docCountInFolder(f._id);
    return (
      <Box key={f._id}>
        <ListItem dense disablePadding
          secondaryAction={
            <Box sx={{ display: 'flex' }}>
              <Tooltip title="New subfolder"><IconButton size="small" onClick={(e) => { e.stopPropagation(); setFolderDialog({ open: true, id: null, name: '', parentId: f._id, category: f.category }); }}><CreateNewFolder fontSize="small" /></IconButton></Tooltip>
              <Tooltip title="Rename"><IconButton size="small" onClick={(e) => { e.stopPropagation(); setFolderDialog({ open: true, id: f._id, name: f.name, parentId: f.parentId, category: f.category }); }}><DriveFileRenameOutline fontSize="small" /></IconButton></Tooltip>
              <Tooltip title="Delete"><IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); deleteFolder(f); }}><DeleteOutline fontSize="small" /></IconButton></Tooltip>
            </Box>
          }
          sx={{ pl: depth * 2.5, borderRadius: 1, bgcolor: selected ? 'rgba(30,107,123,0.12)' : 'transparent' }}>
          <ListItemButton onClick={() => setView(`folder:${f._id}`)} sx={{ borderRadius: 1 }}>
            <ListItemIcon sx={{ minWidth: 34 }}>
              <IconButton size="small" onClick={(e) => { e.stopPropagation(); setExpandedFolders({ ...expandedFolders, [f._id]: !open }); }} sx={{ p: 0.2 }}>
                {open ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
              </IconButton>
              {selected ? <FolderOpen color="primary" fontSize="small" /> : <FolderIcon color="action" fontSize="small" />}
            </ListItemIcon>
            <ListItemText primary={f.name} secondary={count > 0 ? `${count} doc${count > 1 ? 's' : ''}` : null}
              primaryTypographyProps={{ variant: 'body2', fontWeight: selected ? 700 : 400 }} />
          </ListItemButton>
        </ListItem>
        <Collapse in={open} timeout="auto">
          {f.children.map((c) => renderFolderNode(c, depth + 1))}
        </Collapse>
      </Box>
    );
  };

  const docActions = (doc, isBin = false) => (
    <Box sx={{ display: 'flex', gap: 0.2 }}>
      {!isBin && (
        <>
          <Tooltip title="Preview"><IconButton size="small" onClick={() => downloadFile(doc, true)}><Visibility fontSize="small" /></IconButton></Tooltip>
          <Tooltip title="Download"><IconButton size="small" onClick={() => downloadFile(doc)}><Download fontSize="small" /></IconButton></Tooltip>
          <Tooltip title={doc.isFavorite ? 'Unfavorite' : 'Favorite'}>
            <IconButton size="small" onClick={() => toggleFavorite(doc)}>
              {doc.isFavorite ? <Star fontSize="small" color="warning" /> : <StarBorder fontSize="small" />}
            </IconButton>
          </Tooltip>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(doc)}><Edit fontSize="small" /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => deleteDoc(doc)}><DeleteOutline fontSize="small" /></IconButton></Tooltip>
        </>
      )}
      {isBin && (
        <>
          <Tooltip title="Restore"><IconButton size="small" color="success" onClick={() => restoreDoc(doc)}><RestoreFromTrash fontSize="small" /></IconButton></Tooltip>
          <Tooltip title="Delete permanently"><IconButton size="small" color="error" onClick={() => purgeDoc(doc)}><DeleteOutline fontSize="small" /></IconButton></Tooltip>
        </>
      )}
    </Box>
  );

  const renderDocCard = (doc, isBin = false) => (
    <Paper key={doc._id} sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', '&:hover': { boxShadow: 3 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          {fileIcon(doc.file?.mimeType, doc.file?.originalName)}
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={700} noWrap sx={{ cursor: 'pointer' }}
              onClick={() => openDetail(doc)}>{doc.title}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block">
              {doc.file?.originalName}
            </Typography>
          </Box>
        </Box>
        {doc.isFavorite && !isBin && <Star fontSize="small" color="warning" />}
      </Box>
      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1 }}>
        <Chip size="small" variant="outlined" label={catLabel(doc.category)} />
        {doc.folderName && <Chip size="small" icon={<FolderIcon />} label={doc.folderName} variant="outlined" />}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ flexGrow: 1 }}>
        {fmtSize(doc.file?.size)} · v{doc.currentVersion} · {doc.uploadedByName || 'Unknown'} · {format(new Date(doc.createdAt), 'MMM dd, yyyy')}
      </Typography>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>{docActions(doc, isBin)}</Box>
    </Paper>
  );

  const renderDocRow = (doc, isBin = false) => (
    <Paper key={doc._id} sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 2, p: 1.5, '&:hover': { boxShadow: 2 } }}>
      <Box sx={{ display: 'flex' }}>{fileIcon(doc.file?.mimeType, doc.file?.originalName)}</Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="body2" fontWeight={700} noWrap sx={{ cursor: 'pointer' }} onClick={() => openDetail(doc)}>{doc.title}</Typography>
        <Typography variant="caption" color="text.secondary" noWrap display="block">
          {doc.docId} · {doc.file?.originalName} · {fmtSize(doc.file?.size)} · {doc.uploadedByName || '—'} · {format(new Date(doc.createdAt), 'MMM dd, yyyy')}
        </Typography>
      </Box>
      <Chip size="small" variant="outlined" label={catLabel(doc.category)} />
      {doc.folderName && <Chip size="small" icon={<FolderIcon />} label={doc.folderName} variant="outlined" />}
      {doc.isFavorite && <Star fontSize="small" color="warning" />}
      {docActions(doc, isBin)}
    </Paper>
  );

  const viewTitle = view === 'all' ? 'All Documents'
    : view === 'root' ? 'Unfiled Documents'
    : view === 'favorites' ? 'Favorite Documents'
    : view === 'recycle' ? 'Recycle Bin'
    : folders.find((f) => `folder:${f._id}` === view)?.name || 'Folder';

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942' }}>Document Repository</Typography>
          <Typography variant="body2" color="text.secondary">Organize, manage and track organizational documents.</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<Refresh />} onClick={fetchAll}>Refresh</Button>
          <Button variant="outlined" startIcon={<CreateNewFolder />} onClick={() => setFolderDialog({ open: true, id: null, name: '', parentId: null, category: 'other_documents' })}>New Folder</Button>
          <Button variant="contained" startIcon={<Upload />} onClick={() => setUploadOpen(true)}>Upload Document</Button>
        </Box>
      </Box>

      {/* Summary cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard icon={<Description />} label="Total Documents" value={summary?.total} /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<FolderIcon />} label="Total Folders" value={summary?.folders} color="#9A5B13" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<Upload />} label="Recently Uploaded" value={summary?.recent} color="#1B6B4A" /></Grid>
        <Grid item xs={6} sm={3}><StatCard icon={<Star />} label="Favorites" value={summary?.favorites} color="#9A5B13" /></Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Sidebar */}
        <Grid item xs={12} md={3}>
          <Paper sx={{ p: 1.5 }}>
            <List dense disablePadding>
              {[
                ['all', 'All Documents', <Article key="a" fontSize="small" />],
                ['root', 'Unfiled', <InsertDriveFile key="r" fontSize="small" />],
                ['favorites', 'Favorites', <Star key="f" fontSize="small" />],
                ['recycle', 'Recycle Bin', <DeleteOutline key="d" fontSize="small" />],
              ].map(([v, label, icon]) => (
                <ListItem key={v} disablePadding>
                  <ListItemButton selected={view === v} onClick={() => setView(v)} sx={{ borderRadius: 1, mb: 0.3 }}>
                    <ListItemIcon sx={{ minWidth: 34 }}>{icon}</ListItemIcon>
                    <ListItemText primary={label} primaryTypographyProps={{ variant: 'body2', fontWeight: view === v ? 700 : 400 }} />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
            <Divider sx={{ my: 1 }} />
            <Typography variant="caption" color="text.secondary" sx={{ px: 1.5, fontWeight: 700, textTransform: 'uppercase' }}>Folders</Typography>
            <List dense disablePadding sx={{ mt: 0.5 }}>
              {folderTree.map((f) => renderFolderNode(f))}
              {folders.length === 0 && (
                <Typography variant="caption" color="text.secondary" sx={{ px: 1.5, display: 'block', py: 1 }}>No folders yet — click "New Folder".</Typography>
              )}
            </List>
          </Paper>
        </Grid>

        {/* Main content */}
        <Grid item xs={12} md={9}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
              <TextField size="small" placeholder="Search title, file, tags…" value={q}
                onChange={(e) => setQ(e.target.value)}
                InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
                sx={{ flexGrow: 1, minWidth: 200 }} />
              <TextField select size="small" label="Category" value={category}
                onChange={(e) => setCategory(e.target.value)} sx={{ minWidth: 190 }}>
                <MenuItem value="">All Categories</MenuItem>
                {CATEGORIES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
              </TextField>
              <TextField select size="small" label="Sort" value={sort}
                onChange={(e) => setSort(e.target.value)} sx={{ minWidth: 150 }}>
                <MenuItem value="newest">Newest</MenuItem>
                <MenuItem value="oldest">Oldest</MenuItem>
                <MenuItem value="name_asc">Name A–Z</MenuItem>
                <MenuItem value="name_desc">Name Z–A</MenuItem>
                <MenuItem value="size_desc">Largest</MenuItem>
              </TextField>
              <Tooltip title="Grid view"><IconButton onClick={() => setLayout('grid')} color={layout === 'grid' ? 'primary' : 'default'}><GridView /></IconButton></Tooltip>
              <Tooltip title="List view"><IconButton onClick={() => setLayout('list')} color={layout === 'list' ? 'primary' : 'default'}><ViewList /></IconButton></Tooltip>
            </Box>
          </Paper>

          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5, color: '#0F2942' }}>
            {viewTitle} ({docs.length})
          </Typography>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
          ) : docs.length === 0 ? (
            <Paper><EmptyState text={view === 'recycle' ? 'Recycle bin is empty.' : 'No documents found.'} /></Paper>
          ) : layout === 'grid' ? (
            <Grid container spacing={2}>
              {docs.map((d) => <Grid item xs={12} sm={6} lg={4} key={d._id}>{renderDocCard(d, view === 'recycle')}</Grid>)}
            </Grid>
          ) : (
            <Paper sx={{ p: 1 }}>{docs.map((d) => renderDocRow(d, view === 'recycle'))}</Paper>
          )}
        </Grid>
      </Grid>

      {/* Upload dialog */}
      <Dialog open={uploadOpen} onClose={() => !busy && setUploadOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Upload Document</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <Button component="label" variant="outlined" fullWidth sx={{ py: 1.5, borderStyle: 'dashed' }}>
                {uploadFile ? uploadFile.name : 'Choose file (PDF, Office, TXT, CSV, images — max 20MB)'}
                <input hidden type="file" onChange={(e) => setUploadFile(e.target.files[0])} />
              </Button>
            </Grid>
            <Grid item xs={12}><TextField fullWidth required size="small" label="Document Title *" value={uploadForm.title} onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Description" value={uploadForm.description} onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })} /></Grid>
            <Grid item xs={12} sm={6}>
              <TextField select fullWidth size="small" label="Category" value={uploadForm.category} onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}>
                {CATEGORIES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select fullWidth size="small" label="Folder" value={uploadForm.folderId} onChange={(e) => setUploadForm({ ...uploadForm, folderId: e.target.value })}>
                <MenuItem value="">Root (no folder)</MenuItem>
                {folders.map((f) => <MenuItem key={f._id} value={f._id}>{f.name}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth size="small" label="Tags (comma separated)" value={uploadForm.tags} onChange={(e) => setUploadForm({ ...uploadForm, tags: e.target.value })} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadOpen(false)} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={handleUpload} disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</Button>
        </DialogActions>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={Boolean(editing)} onClose={() => !busy && setEditing(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Edit Document</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}><TextField fullWidth size="small" label="Title" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth multiline minRows={2} size="small" label="Description" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></Grid>
            <Grid item xs={12} sm={6}>
              <TextField select fullWidth size="small" label="Category" value={editForm.category || ''} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}>
                {CATEGORIES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select fullWidth size="small" label="Folder" value={editForm.folderId || ''} onChange={(e) => setEditForm({ ...editForm, folderId: e.target.value })}>
                <MenuItem value="">Root (no folder)</MenuItem>
                {folders.map((f) => <MenuItem key={f._id} value={f._id}>{f.name}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth size="small" label="Tags (comma separated)" value={editForm.tags || ''} onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel control={<Checkbox checked={Boolean(editForm.isFavorite)} onChange={(e) => setEditForm({ ...editForm, isFavorite: e.target.checked })} size="small" />} label="Mark as favorite" />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={saveEdit} disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
        </DialogActions>
      </Dialog>

      {/* Folder dialog */}
      <Dialog open={folderDialog.open} onClose={() => !busy && setFolderDialog({ ...folderDialog, open: false })} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>{folderDialog.id ? 'Edit Folder' : 'New Folder'}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}><TextField fullWidth size="small" label="Folder Name" value={folderDialog.name} onChange={(e) => setFolderDialog({ ...folderDialog, name: e.target.value })} /></Grid>
            <Grid item xs={12}>
              <TextField select fullWidth size="small" label="Parent Folder" value={folderDialog.parentId || ''} onChange={(e) => setFolderDialog({ ...folderDialog, parentId: e.target.value })}>
                <MenuItem value="">None (top level)</MenuItem>
                {folders.filter((f) => f._id !== folderDialog.id).map((f) => <MenuItem key={f._id} value={f._id}>{f.name}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField select fullWidth size="small" label="Default Category" value={folderDialog.category} onChange={(e) => setFolderDialog({ ...folderDialog, category: e.target.value })}>
                {CATEGORIES.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFolderDialog({ ...folderDialog, open: false })} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={saveFolder} disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
        </DialogActions>
      </Dialog>

      {/* Detail dialog */}
      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          {detail && fileIcon(detail.file?.mimeType, detail.file?.originalName)}
          {detail?.title}
          <IconButton size="small" onClick={() => setDetail(null)} sx={{ ml: 'auto' }}><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {detail && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={7}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  {detail.docId} · {detail.file?.originalName} · {fmtSize(detail.file?.size)} · Uploaded by {detail.uploadedByName || '—'} on {format(new Date(detail.createdAt), 'MMM dd, yyyy HH:mm')}
                </Typography>
                {detail.description && <Typography variant="body2" sx={{ mb: 2, whiteSpace: 'pre-wrap' }}>{detail.description}</Typography>}
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                  <Chip size="small" variant="outlined" label={catLabel(detail.category)} />
                  {detail.folderName && <Chip size="small" icon={<FolderIcon />} label={detail.folderName} variant="outlined" />}
                  {(detail.tags || []).map((t) => <Chip key={t} size="small" label={`#${t}`} variant="outlined" />)}
                </Box>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <Button size="small" variant="contained" startIcon={<Download />} onClick={() => downloadFile(detail)}>Download</Button>
                  <Button size="small" variant="outlined" startIcon={<Visibility />} onClick={() => downloadFile(detail, true)}>Preview</Button>
                  <Button size="small" variant="outlined" startIcon={<Edit />} onClick={() => { setDetail(null); openEdit(detail); }}>Edit</Button>
                </Box>

                <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <History fontSize="small" /> Version History ({detail.versionCount})
                </Typography>
                <List dense disablePadding sx={{ mb: 2 }}>
                  {(detail.versions || []).map((v) => (
                    <ListItem key={v.version} disableGutters
                      secondaryAction={<Typography variant="caption" color="text.secondary">{v.current ? 'Current' : `${fmtSize(v.size)}`}</Typography>}>
                      <ListItemText
                        primary={`v${v.version} — ${v.originalName}`}
                        secondary={`${v.uploadedByName || '—'} · ${format(new Date(v.uploadedAt), 'MMM dd, yyyy')}${v.current ? '' : ` · ${fmtSize(v.size)}`}`} />
                    </ListItem>
                  ))}
                </List>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <Button size="small" variant="outlined" component="label">
                    Upload new version
                    <input hidden type="file" onChange={(e) => setVersionFile(e.target.files[0])} />
                  </Button>
                  {versionFile && (
                    <>
                      <Typography variant="caption" color="text.secondary">{versionFile.name}</Typography>
                      <Button size="small" variant="contained" onClick={addVersion} disabled={busy}>Save</Button>
                      <IconButton size="small" onClick={() => setVersionFile(null)}><Close fontSize="small" /></IconButton>
                    </>
                  )}
                </Box>
              </Grid>
              <Grid item xs={12} md={5}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Activity History</Typography>
                <List dense disablePadding sx={{ maxHeight: 340, overflow: 'auto' }}>
                  {(detail.activity || []).map((a, i) => (
                    <ListItem key={i} disableGutters>
                      <ListItemText
                        primary={a.detail || a.action.replace(/_/g, ' ')}
                        secondary={`${a.actorName || 'System'} · ${formatDistanceToNow(new Date(a.at), { addSuffix: true })}`} />
                    </ListItem>
                  ))}
                </List>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setDetail(null)}>Close</Button></DialogActions>
      </Dialog>
    </Box>
  );
};

export default DocumentRepository;
