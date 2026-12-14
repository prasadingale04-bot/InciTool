import React, { useRef } from 'react';
import { Box, Button, Chip, Typography, Alert } from '@mui/material';
import { AttachFile, InsertDriveFile, Close } from '@mui/icons-material';
import toast from 'react-hot-toast';

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const AttachmentUpload = ({ files, onChange, confidential = true }) => {
  const inputRef = useRef(null);

  const handleFiles = (e) => {
    const selected = Array.from(e.target.files || []);
    const accepted = [];
    selected.forEach((f) => {
      if (!ALLOWED_TYPES.includes(f.type)) {
        toast.error(`"${f.name}" — unsupported file type`);
        return;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast.error(`"${f.name}" exceeds the 5 MB limit`);
        return;
      }
      accepted.push(f);
    });
    if (accepted.length) {
      onChange([...files, ...accepted]);
      toast.success(`${accepted.length} file(s) attached`);
    }
    e.target.value = '';
  };

  const removeFile = (index) => {
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <Box sx={{ mt: 1 }}>
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        accept={ALLOWED_TYPES.join(',')}
        onChange={handleFiles}
      />
      <Button
        variant="outlined"
        startIcon={<AttachFile />}
        onClick={() => inputRef.current?.click()}
        sx={{ textTransform: 'none' }}
      >
        Attach evidence
      </Button>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
        PNG, JPG, WebP, PDF, TXT or DOC up to 5 MB each. Attachments are stored confidentially.
      </Typography>

      {files.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
          {files.map((f, i) => (
            <Chip
              key={`${f.name}-${i}`}
              icon={<InsertDriveFile sx={{ fontSize: 16 }} />}
              label={`${f.name} (${formatSize(f.size)})`}
              onDelete={() => removeFile(i)}
              deleteIcon={<Close fontSize="small" />}
              variant="outlined"
              sx={{ maxWidth: 320 }}
            />
          ))}
        </Box>
      )}

      {confidential && (
        <Alert severity="info" sx={{ mt: 1.5, py: 0.5 }}>
          <Typography variant="caption">
            Attachments are visible only to authorized counsellors handling this case.
          </Typography>
        </Alert>
      )}
    </Box>
  );
};

export default AttachmentUpload;
