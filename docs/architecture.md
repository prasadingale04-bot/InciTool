# InciTool Architecture

## System Overview

InciTool is a full-stack web application following a traditional 3-tier architecture:

1. **Presentation Layer** - React.js frontend
2. **Application Layer** - Express.js backend API
3. **Data Layer** - MongoDB database

## Frontend Architecture

### Component Structure
```
src/
├── components/     # Reusable UI components
├── layouts/        # Page layouts (MainLayout)
├── pages/          # Route-based page components
├── features/       # Feature-specific components
├── services/       # API service layer
├── context/        # State management (AuthContext)
├── routes/         # Protected route wrappers
├── theme/          # Material-UI theme
└── utils/          # Helper functions
```

### State Management
- **AuthContext**: Manages authentication state and user session
- **Local State**: Component-level state using React hooks
- **Server State**: Data fetched via API calls

### Routing
- React Router for client-side routing
- Protected routes require authentication
- Role-based routes enforce RBAC

### API Communication
- Axios for HTTP requests
- Interceptors for token injection
- Centralized error handling

## Backend Architecture

### Layered Architecture
```
src/
├── config/         # Configuration (database, JWT, email)
├── controllers/    # Request handlers (business logic)
├── middleware/     # Express middleware (auth, validation)
├── models/         # Mongoose schemas (data models)
├── routes/         # Route definitions (API endpoints)
├── services/       # Business logic services
├── utils/          # Utility functions
├── validators/     # Input validation schemas
└── sockets/        # WebSocket (Socket.IO) setup
```

### Design Patterns
- **MVC Pattern**: Models, Views (Controllers), Routes
- **Middleware Pattern**: Request processing pipeline
- **Repository Pattern**: Data access through models
- **Service Pattern**: Business logic separation

### API Design
- RESTful API design
- Consistent response format
- Proper HTTP status codes
- Error handling middleware

## Database Design

### Collections
1. **users** - User accounts and authentication
2. **reports** - Incident reports
3. **cases** - Case management
4. **caseHistory** - Case change history
5. **messages** - Secure messaging
6. **notifications** - User notifications
7. **auditLogs** - System audit trail
8. **attachments** - File attachments

### Relationships
- User → Reports (one-to-many)
- Report → Case (one-to-one)
- Case → CaseHistory (one-to-many)
- Case → Messages (one-to-many)
- User → Messages (one-to-many)
- User → Notifications (one-to-many)
- User → AuditLogs (one-to-many)

### Indexes
- Email (unique)
- Report number (unique)
- Case number (unique)
- Status
- Assigned counsellor
- Timestamps

## Security Architecture

### Authentication Flow
1. User submits credentials
2. Server validates credentials
3. Server generates JWT token
4. Client stores token
5. Client includes token in requests
6. Server verifies token on protected routes

### Authorization Flow
1. User authenticated via middleware
2. Role checked via authorization middleware
3. Object-level access verified
4. Request allowed or denied

### Data Protection
- Passwords hashed with bcrypt
- Sensitive fields excluded from API responses
- Anonymous reports don't store reporter identity
- Audit logs don't store sensitive content
- File uploads validated and sanitized

## Real-Time Communication

### WebSocket Architecture
- Socket.IO for real-time messaging
- Room-based communication (per case)
- Event-driven message broadcasting
- Fallback to polling if needed

### Events
- `join-case` - Join case room
- `leave-case` - Leave case room
- `new-message` - New message notification
- `notification` - User notification

## Scalability Considerations

### Horizontal Scaling
- Stateless API design
- JWT authentication (no server-side sessions)
- Database connection pooling
- File storage abstraction

### Vertical Scaling
- Efficient database queries
- Pagination for large datasets
- Caching strategies (to be implemented)
- Lazy loading for large data

## Deployment Architecture

### Development
- Local MongoDB instance
- Frontend dev server (Vite)
- Backend dev server (nodemon)

### Production
- Managed MongoDB (MongoDB Atlas)
- Frontend static hosting (Vercel/Netlify)
- Backend hosting (Heroku/AWS)
- CDN for static assets
- Load balancer (if needed)

## Monitoring & Logging

### Application Logs
- Request logs
- Error logs
- Audit logs (persistent)

### Metrics (to be implemented)
- API response times
- Error rates
- User activity
- System health

## Backup & Recovery

### Database Backups
- Regular automated backups
- Point-in-time recovery
- Backup retention policy

### File Storage
- Redundant storage
- Version control for uploads
- Backup of uploaded files
