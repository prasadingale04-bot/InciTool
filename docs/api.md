# InciTool API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

## Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message",
  "errorCode": "ERROR_CODE"
}
```

## Endpoints

### Authentication

#### Register
```http
POST /auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123!",
  "confirmPassword": "Password123!"
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "Password123!"
}
```

**Response (without 2FA):**
```json
{
  "success": true,
  "data": {
    "token": "jwt_token_here",
    "user": {
      "id": "user_id",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "reporter",
      "twoFactorEnabled": false
    }
  }
}
```

**Response (with 2FA):**
```json
{
  "success": true,
  "data": {
    "requiresTwoFactor": true,
    "userId": "user_id"
  }
}
```

#### Verify Email
```http
GET /auth/verify-email?token=verification_token
```

#### Forgot Password
```http
POST /auth/forgot-password
Content-Type: application/json

{
  "email": "john@example.com"
}
```

#### Reset Password
```http
POST /auth/reset-password
Content-Type: application/json

{
  "token": "reset_token",
  "password": "NewPassword123!",
  "confirmPassword": "NewPassword123!"
}
```

#### Get Profile
```http
GET /auth/profile
Authorization: Bearer <token>
```

#### Update Profile
```http
PATCH /auth/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "John Updated"
}
```

#### Change Password
```http
POST /auth/change-password
Authorization: Bearer <token>
Content-Type: application/json

{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewPassword123!",
  "confirmPassword": "NewPassword123!"
}
```

### Two-Factor Authentication

#### Setup 2FA
```http
POST /auth/2fa/setup
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "secret": "base32_secret",
    "qrCode": "data:image/png;base64,..."
  }
}
```

#### Verify 2FA Setup
```http
POST /auth/2fa/verify-setup
Authorization: Bearer <token>
Content-Type: application/json

{
  "token": "123456"
}
```

#### Verify 2FA Login
```http
POST /auth/2fa/verify-login
Content-Type: application/json

{
  "userId": "user_id",
  "token": "123456"
}
```

#### Disable 2FA
```http
POST /auth/2fa/disable
Authorization: Bearer <token>
Content-Type: application/json

{
  "password": "Password123!"
}
```

#### Regenerate Backup Codes
```http
POST /auth/2fa/regenerate-backup-codes
Authorization: Bearer <token>
Content-Type: application/json

{
  "password": "Password123!"
}
```

### Reports

#### Create Report
```http
POST /reports
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Incident Title",
  "description": "Detailed description",
  "category": "harassment",
  "incidentDate": "2024-01-15",
  "location": "Office",
  "personsInvolved": "John Doe",
  "anonymous": false
}
```

#### Get Reports
```http
GET /reports?status=active&category=harassment&page=1&limit=10
Authorization: Bearer <token>
```

#### Get Report by ID
```http
GET /reports/:id
Authorization: Bearer <token>
```

#### Get Anonymous Report by Tracking ID
```http
GET /reports/tracking/:trackingId
```

### Cases

#### Create Case
```http
POST /cases
Authorization: Bearer <token>
Content-Type: application/json

{
  "reportId": "report_id"
}
```

**Roles:** counsellor, coordinator

#### Get Cases
```http
GET /cases?status=active&priority=high&page=1&limit=10
Authorization: Bearer <token>
```

**Roles:** counsellor, coordinator

#### Get Case by ID
```http
GET /cases/:id
Authorization: Bearer <token>
```

**Roles:** counsellor, coordinator

#### Assign Case
```http
POST /cases/:id/assign
Authorization: Bearer <token>
Content-Type: application/json

{
  "counsellorId": "counsellor_id"
}
```

**Roles:** counsellor, coordinator

#### Update Case Status
```http
PATCH /cases/:id/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "investigation_in_progress",
  "priority": "high"
}
```

**Roles:** counsellor, coordinator

#### Add Investigation Note
```http
POST /cases/:id/notes
Authorization: Bearer <token>
Content-Type: application/json

{
  "content": "Investigation note content"
}
```

**Roles:** counsellor, coordinator

#### Archive Case
```http
POST /cases/:id/archive
Authorization: Bearer <token>
```

**Roles:** counsellor, coordinator

### Messages

#### Send Message
```http
POST /messages/:caseId
Authorization: Bearer <token>
Content-Type: application/json

{
  "content": "Message content",
  "receiverId": "receiver_user_id"
}
```

#### Get Messages
```http
GET /messages/:caseId?page=1&limit=50
Authorization: Bearer <token>
```

#### Mark as Read
```http
PATCH /messages/:id/read
Authorization: Bearer <token>
```

### Notifications

#### Get Notifications
```http
GET /notifications?unreadOnly=true&page=1&limit=20
Authorization: Bearer <token>
```

#### Mark as Read
```http
PATCH /notifications/:id/read
Authorization: Bearer <token>
```

#### Mark All as Read
```http
POST /notifications/mark-all-read
Authorization: Bearer <token>
```

### Dashboard

#### Reporter Summary
```http
GET /dashboard/reporter
Authorization: Bearer <token>
```

**Roles:** reporter

#### Counsellor Summary
```http
GET /dashboard/counsellor
Authorization: Bearer <token>
```

**Roles:** counsellor, coordinator

#### Coordinator Summary
```http
GET /dashboard/coordinator
Authorization: Bearer <token>
```

**Roles:** coordinator

#### Analytics
```http
GET /dashboard/analytics?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <token>
```

**Roles:** coordinator

### Audit Logs

#### Get Audit Logs
```http
GET /audit-logs?action=login&resourceType=user&page=1&limit=50
Authorization: Bearer <token>
```

**Roles:** coordinator

### Attachments

#### Upload File
```http
POST /attachments
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: <file>
caseId: "case_id"  // or reportId
```

#### Download File
```http
GET /attachments/:id
Authorization: Bearer <token>
```

## Error Codes

| Code | Description |
|------|-------------|
| NO_TOKEN | No authentication token provided |
| INVALID_TOKEN | Invalid or expired token |
| AUTH_FAILED | Authentication failed |
| MISSING_FIELDS | Required fields are missing |
| INVALID_CREDENTIALS | Invalid email or password |
| EMAIL_EXISTS | Email already registered |
| PASSWORD_MISMATCH | Passwords do not match |
| PASSWORD_TOO_SHORT | Password must be at least 8 characters |
| ACCESS_DENIED | Insufficient permissions |
| REPORT_NOT_FOUND | Report not found |
| CASE_NOT_FOUND | Case not found |
| USER_NOT_FOUND | User not found |
| INVALID_STATUS | Invalid status transition |
| DUPLICATE_FIELD | Duplicate field value |
| VALIDATION_ERROR | Input validation failed |
| INTERNAL_ERROR | Internal server error |

## Rate Limiting

Authentication endpoints are rate-limited:
- Window: 15 minutes
- Max requests: 100 per IP

## Pagination

List endpoints support pagination:
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10/20/50 depending on endpoint)

Response includes pagination metadata:
```json
{
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "pages": 10
  }
}
```
