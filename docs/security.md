# InciTool Security Documentation

## Overview

InciTool implements multiple layers of security to protect sensitive incident data and ensure confidentiality, integrity, and availability.

## Authentication Security

### Password Storage
- All passwords are hashed using bcrypt with a salt factor of 10
- Passwords are never stored in plaintext
- Password hashes are never returned in API responses

### JWT Tokens
- Access tokens expire after 7 days
- Tokens are signed using HS256 algorithm
- JWT secret is stored in environment variables
- Sensitive data is never stored in JWT payload

### Two-Factor Authentication
- TOTP-based 2FA using Speakeasy
- QR code generation for authenticator apps
- Backup codes for recovery
- 2FA verification required for privileged accounts (recommended)

### Session Management
- Stateless authentication using JWT
- No server-side sessions
- Tokens stored on client (localStorage)
- Token invalidation on logout

## Authorization Security

### Role-Based Access Control (RBAC)
- Three roles: reporter, counsellor, coordinator
- Least privilege principle enforced
- Role checks on all protected endpoints
- Middleware-based authorization

### Object-Level Authorization
- Users can only access their own data
- Counsellors can only access assigned cases
- Coordinators have organization-wide access
- Anonymous reports don't expose reporter identity

### Route Protection
- All API endpoints require authentication
- Role-based route protection
- Object-level access verification
- IDOR (Insecure Direct Object Reference) prevention

## Data Protection

### Sensitive Data Handling
- Password hashes excluded from API responses
- 2FA secrets excluded from API responses
- Backup codes excluded from API responses
- Anonymous reports don't store reporter identity

### Anonymous Reporting
- No personally identifying information stored
- Generated tracking ID for follow-up
- Reporter identity not exposed to counsellors
- Limited information returned via tracking ID

### Audit Log Privacy
- Passwords never logged
- 2FA secrets never logged
- Sensitive message content not logged
- IP addresses logged for security monitoring

## API Security

### Input Validation
- Server-side validation on all inputs
- Express-validator for request validation
- Mongoose schema validation
- File type and size validation

### SQL/NoSQL Injection Prevention
- Mongoose ORM prevents NoSQL injection
- Parameterized queries
- Input sanitization
- Schema-based validation

### XSS Prevention
- React automatically escapes JSX
- Content-Security-Policy headers
- Input sanitization where needed
- No unsafe innerHTML usage

### CSRF Protection
- SameSite cookie attributes
- CORS configuration
- Origin header validation
- Token-based authentication (not cookie-based)

### Rate Limiting
- Authentication endpoints rate-limited
- 100 requests per 15 minutes per IP
- Prevents brute-force attacks
- Configurable limits

## File Upload Security

### File Validation
- Allowed file types: .pdf, .doc, .docx, .jpg, .jpeg, .png
- Maximum file size: 5MB (configurable)
- MIME type validation
- File extension validation

### File Storage
- Random filename generation
- Original filename stored separately
- Safe file path handling
- Path traversal prevention

### File Access
- Authorization checks before download
- No direct file URLs exposed
- Audit logging for downloads
- File access based on case/report permissions

## Communication Security

### HTTPS (Production)
- TLS/SSL encryption in production
- Secure cookie attributes
- HSTS headers
- Certificate validation

### CORS Configuration
- Configured allowed origins
- Credentials support
- Preflight request handling
- Origin validation

### Security Headers
- Helmet middleware for security headers
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection
- Strict-Transport-Security

## Error Handling

### Error Messages
- Generic error messages for users
- Detailed errors logged server-side
- No stack traces in production
- No sensitive data in errors

### Error Logging
- Comprehensive error logging
- Separate error logs
- Log aggregation (to be implemented)
- Error monitoring (to be implemented)

## Audit Logging

### Logged Events
- Login/logout
- Failed authentication attempts
- 2FA enable/disable
- Password changes
- Report creation
- Case actions
- Message events
- File uploads/downloads
- Permission changes

### Log Integrity
- Immutable-style logging
- Timestamped entries
- Actor identification
- IP address and user agent logging

## Database Security

### MongoDB Security
- Authentication enabled
- Role-based database access
- Network access restrictions
- Encryption at rest (Atlas)

### Connection Security
- Connection string in environment variables
- No hardcoded credentials
- Connection pooling
- Secure connection options

## Environment Security

### Environment Variables
- Sensitive data in .env files
- .env files in .gitignore
- Separate configs for environments
- No secrets in code

### Dependency Security
- Regular dependency updates
- npm audit for vulnerabilities
- Locked dependency versions
- Vulnerability scanning (to be implemented)

## Monitoring & Alerting

### Security Monitoring (To Be Implemented)
- Failed login attempt alerts
- Unusual activity detection
- Rate limit breach alerts
- Data access monitoring

### Incident Response (To Be Implemented)
- Security incident procedures
- Data breach response plan
- Communication protocols
- Recovery procedures

## Compliance Considerations

### Data Privacy
- GDPR principles followed
- Data minimization
- Purpose limitation
- User consent

### Data Retention
- Configurable retention policies
- Automated data deletion
- Archive policies
- Legal hold procedures

## Best Practices

### Development
- Never commit secrets
- Use environment variables
- Regular security reviews
- Dependency updates

### Deployment
- Use HTTPS in production
- Secure database connections
- Configure firewalls
- Regular backups

### Operations
- Monitor security logs
- Update dependencies
- Review access logs
- Security training

## Known Limitations

1. **Anonymous Reporting**: While designed to minimize identity exposure, anonymity is not mathematically guaranteed. System administrators with database access could potentially correlate data.

2. **Email Security**: Email verification and password reset rely on email security. If a user's email is compromised, their account could be at risk.

3. **File Storage**: Currently using local storage. Production should use cloud storage with encryption.

4. **Real-time Security**: WebSocket connections use the same JWT authentication. Additional security measures for WebSocket could be implemented.

## Security Checklist

- [x] Password hashing with bcrypt
- [x] JWT authentication
- [x] Role-based access control
- [x] Object-level authorization
- [x] Input validation
- [x] File upload validation
- [x] Rate limiting
- [x] Security headers (Helmet)
- [x] CORS configuration
- [x] Audit logging
- [x] Environment variable protection
- [x] Error handling
- [ ] HTTPS enforcement (production)
- [ ] Security monitoring
- [ ] Dependency scanning
- [ ] Penetration testing
- [ ] Security training
