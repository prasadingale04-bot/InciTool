const crypto = require('crypto');

// AES-256-GCM encryption for sensitive counselling fields.
// Key derived from SESSION_ENCRYPTION_KEY (falls back to JWT_SECRET).

const getKey = () => {
  const secret = process.env.SESSION_ENCRYPTION_KEY || process.env.JWT_SECRET || 'incitool-dev-key';
  return crypto.createHash('sha256').update(String(secret)).digest();
};

const encryptText = (text) => {
  if (!text || typeof text !== 'string') return text;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
};

const decryptText = (payload) => {
  if (!payload || typeof payload !== 'string' || !payload.startsWith('enc:')) return payload;
  try {
    const [, ivHex, tagHex, dataHex] = payload.split(':');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
  } catch {
    return '[decryption failed]';
  }
};

module.exports = { encryptText, decryptText };
