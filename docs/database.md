# InciTool Database Documentation

## Overview

InciTool uses MongoDB as its primary database. MongoDB was chosen for its flexibility, scalability, and document-oriented nature which fits well with the hierarchical data structures used in incident management.

## Collections

### 1. users

Stores user account information and authentication data.

**Schema:**
```javascript
{
  _id: ObjectId,
  name: String (required),
  email: String (required, unique),
  passwordHash: String (required, hidden),
  role: String (enum: ['reporter', 'counsellor', 'coordinator']),
  isEmailVerified: Boolean (default: false),
  emailVerificationToken: String (hidden),
  emailVerificationExpires: Date (hidden),
  twoFactorEnabled: Boolean (default: false),
  twoFactorSecret: String (hidden),
  backupCodes: [String] (hidden),
  passwordResetToken: String (hidden),
  passwordResetExpires: Date (hidden),
  lastLogin: Date,
  isActive: Boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `email` (unique)

**Security Notes:**
- `passwordHash` is never returned in API responses
- `twoFactorSecret` and `backupCodes` are never returned
- Verification tokens have expiration dates

### 2. reports

Stores incident reports submitted by reporters.

**Schema:**
```javascript
{
  _id: ObjectId,
  reportNumber: String (required, unique),
  title: String (required),
  description: String (required),
  category: String (enum: ['harassment', 'discrimination', 'violence', 'theft', 'misconduct', 'other']),
  incidentDate: Date (required),
  location: String,
  personsInvolved: String,
  anonymous: Boolean (default: false),
  reporterId: ObjectId (ref: 'users'),
  anonymousTrackingId: String (unique, sparse),
  status: String (enum: ['submitted', 'under_review', 'active', 'assigned', 'investigation_in_progress', 'awaiting_information', 'resolved', 'closed', 'archived']),
  priority: String (enum: ['low', 'medium', 'high', 'critical']),
  attachments: [ObjectId] (ref: 'attachments'),
  caseId: ObjectId (ref: 'cases'),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `reportNumber` (unique)
- `reporterId`
- `status`
- `anonymousTrackingId` (sparse, unique)

**Security Notes:**
- For anonymous reports, `reporterId` is null
- `anonymousTrackingId` is only generated for anonymous reports
- Reporter identity is never exposed for anonymous reports

### 3. cases

Stores case information for active investigations.

**Schema:**
```javascript
{
  _id: ObjectId,
  caseNumber: String (required, unique),
  reportId: ObjectId (ref: 'reports', required),
  assignedCounsellor: ObjectId (ref: 'users'),
  status: String (enum: ['submitted', 'under_review', 'active', 'assigned', 'investigation_in_progress', 'awaiting_information', 'resolved', 'closed', 'archived']),
  priority: String (enum: ['low', 'medium', 'high', 'critical']),
  investigationNotes: [{
    content: String (required),
    author: ObjectId (ref: 'users', required),
    createdAt: Date
  }],
  resolution: String,
  attachments: [ObjectId] (ref: 'attachments'),
  closedAt: Date,
  archivedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `caseNumber` (unique)
- `reportId`
- `assignedCounsellor`
- `status`

**Relationships:**
- One-to-one with reports
- One-to-many with caseHistory
- One-to-many with messages

### 4. caseHistory

Stores history of case changes for audit trail.

**Schema:**
```javascript
{
  _id: ObjectId,
  caseId: ObjectId (ref: 'cases', required),
  action: String (enum: ['case_created', 'case_assigned', 'case_reassigned', 'status_changed', 'priority_changed', 'note_added', 'message_sent', 'attachment_uploaded', 'case_closed', 'case_archived']),
  previousValue: Mixed,
  newValue: Mixed,
  performedBy: ObjectId (ref: 'users', required),
  timestamp: Date (default: Date.now),
  metadata: Mixed
}
```

**Indexes:**
- `caseId`
- `performedBy`
- `timestamp` (descending)

**Purpose:**
- Immutable audit trail
- Track all case modifications
- Enable case timeline reconstruction

### 5. messages

Stores secure messages between reporters and counsellors.

**Schema:**
```javascript
{
  _id: ObjectId,
  caseId: ObjectId (ref: 'cases', required),
  senderId: ObjectId (ref: 'users', required),
  receiverId: ObjectId (ref: 'users', required),
  content: String (required),
  readAt: Date,
  isDeleted: Boolean (default: false),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `caseId`
- `senderId`
- `receiverId`
- `createdAt` (descending)

**Security Notes:**
- Messages are only accessible to authorized users
- Soft delete with `isDeleted` flag
- Read receipts tracked via `readAt`

### 6. notifications

Stores user notifications.

**Schema:**
```javascript
{
  _id: ObjectId,
  userId: ObjectId (ref: 'users', required),
  type: String (enum: ['new_report', 'case_assigned', 'case_reassigned', 'status_changed', 'new_message', 'investigation_update', 'request_information', 'case_closed', 'system_event']),
  title: String (required),
  message: String (required),
  relatedCaseId: ObjectId (ref: 'cases'),
  relatedReportId: ObjectId (ref: 'reports'),
  isRead: Boolean (default: false),
  readAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `userId`
- `isRead`
- `createdAt` (descending)

**Purpose:**
- Real-time user notifications
- System event communication
- Case-related updates

### 7. auditLogs

Stores comprehensive audit trail of system events.

**Schema:**
```javascript
{
  _id: ObjectId,
  actorId: ObjectId (ref: 'users', required),
  action: String (enum: ['login', 'logout', 'failed_login', '2fa_enabled', '2fa_disabled', '2fa_verified', 'password_changed', 'password_reset', 'report_created', 'report_viewed', 'case_created', 'case_activated', 'case_assigned', 'case_reassigned', 'status_changed', 'note_created', 'note_updated', 'message_sent', 'attachment_uploaded', 'attachment_downloaded', 'case_closed', 'case_archived', 'permission_changed']),
  resourceType: String (enum: ['user', 'report', 'case', 'message', 'notification', 'attachment', 'audit_log']),
  resourceId: ObjectId,
  metadata: Mixed,
  ipAddress: String,
  userAgent: String,
  timestamp: Date (default: Date.now),
  success: Boolean (default: true),
  errorMessage: String
}
```

**Indexes:**
- `actorId`
- `action`
- `resourceType` + `resourceId`
- `timestamp` (descending)

**Security Notes:**
- Passwords never logged
- 2FA secrets never logged
- Sensitive message content not logged
- IP addresses logged for security monitoring

### 8. attachments

Stores file attachment metadata.

**Schema:**
```javascript
{
  _id: ObjectId,
  caseId: ObjectId (ref: 'cases'),
  reportId: ObjectId (ref: 'reports'),
  uploadedBy: ObjectId (ref: 'users', required),
  originalName: String (required),
  storedName: String (required, unique),
  mimeType: String (required),
  size: Number (required),
  storagePath: String (required),
  isDeleted: Boolean (default: false),
  deletedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `caseId`
- `reportId`
- `uploadedBy`
- `storedName` (unique)

**Security Notes:**
- Original filename stored separately
- Random filename generated for storage
- File access requires authorization
- Soft delete with `isDeleted` flag

## Relationships

### User Relationships
- User → Reports (one-to-many, as reporter)
- User → Cases (one-to-many, as assigned counsellor)
- User → Messages (one-to-many, as sender)
- User → Messages (one-to-many, as receiver)
- User → Notifications (one-to-many)
- User → AuditLogs (one-to-many, as actor)
- User → Attachments (one-to-many, as uploader)

### Report Relationships
- Report → User (many-to-one, reporter)
- Report → Case (one-to-one)
- Report → Attachments (one-to-many)

### Case Relationships
- Case → Report (many-to-one)
- Case → User (many-to-one, assigned counsellor)
- Case → CaseHistory (one-to-many)
- Case → Messages (one-to-many)
- Case → Attachments (one-to-many)

## Data Lifecycle

### Report Lifecycle
1. **Submitted** - Initial state
2. **Under Review** - Being reviewed by counsellor
3. **Active** - Case created from report
4. **Assigned** - Counsellor assigned
5. **Investigation In Progress** - Active investigation
6. **Awaiting Information** - Waiting for additional info
7. **Resolved** - Issue resolved
8. **Closed** - Case closed
9. **Archived** - Case archived

### Case Lifecycle
Same as report lifecycle, with additional states for investigation phases.

## Indexing Strategy

### Performance Indexes
- All foreign keys indexed
- Unique constraints on identifiers
- Compound indexes for common queries
- Timestamp indexes for sorting

### Query Optimization
- Use indexed fields in queries
- Avoid large skip values (use cursor-based pagination)
- Use projection to limit returned fields
- Consider read preferences for scaling

## Backup Strategy

### Backup Types
1. **Full Backups** - Complete database backup
2. **Incremental Backups** - Changes since last backup
3. **Point-in-Time Recovery** - Restore to specific timestamp

### Backup Frequency
- Development: Daily
- Production: Hourly
- Retention: 30 days

### Backup Commands
```bash
# Using mongodump
mongodump --uri="mongodb://localhost:27017/incitool" --out=/backup/path

# Using MongoDB Atlas
# Automated backups configured in Atlas console
```

## Migration Strategy

### Schema Changes
1. Create migration script
2. Test on development database
3. Backup production database
4. Run migration on production
5. Verify data integrity

### Migration Example
```javascript
// migrations/add_new_field.js
const mongoose = require('mongoose');
const User = require('../models/User');

async function migrate() {
  await mongoose.connect(process.env.MONGODB_URI);
  
  await User.updateMany(
    { newField: { $exists: false } },
    { $set: { newField: 'default_value' } }
  );
  
  console.log('Migration completed');
  process.exit(0);
}

migrate().catch(console.error);
```

## Data Retention

### Retention Policies
- **Audit Logs**: 1 year
- **Notifications**: 90 days
- **Deleted Attachments**: 30 days
- **Archived Cases**: Indefinite

### Cleanup Jobs
```javascript
// Example cleanup job
async function cleanupOldNotifications() {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 90);
  
  await Notification.deleteMany({
    createdAt: { $lt: cutoffDate },
    isRead: true
  });
}
```

## Scaling Considerations

### Horizontal Scaling
- Use MongoDB sharding for large datasets
- Read replicas for read-heavy workloads
- Connection pooling for high concurrency

### Vertical Scaling
- Increase RAM for larger working sets
- SSD storage for better I/O
- CPU for complex aggregations

## Monitoring

### Key Metrics
- Database connection pool usage
- Query performance
- Index efficiency
- Disk space usage
- Replication lag (if using replica set)

### Monitoring Tools
- MongoDB Atlas (if using Atlas)
- MongoDB Ops Manager
- Custom monitoring scripts
- Application performance monitoring

## Security

### Database Security
- Enable authentication
- Use role-based access control
- Network access restrictions
- Encryption at rest (Atlas)
- SSL/TLS for connections

### Data Encryption
- Field-level encryption for sensitive data (to be implemented)
- Transparent data encryption (Atlas)
- Application-level encryption for highly sensitive fields

## Troubleshooting

### Common Issues

**Slow Queries**
- Check query execution plan
- Add missing indexes
- Optimize query structure
- Consider denormalization

**Connection Issues**
- Check connection string
- Verify network connectivity
- Check connection pool settings
- Review firewall rules

**Memory Issues**
- Increase working set size
- Optimize queries
- Use projection to limit data
- Consider pagination
