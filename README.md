# InciTool - Digital Incident Reporting and Investigation Platform

A secure web-based confidential case management system designed for organizations to receive, investigate, manage, document, communicate about, and archive confidential incident reports.

## Features

### Authentication & Security
- User registration with email verification
- Secure login with JWT authentication
- Two-Factor Authentication (2FA) using TOTP
- Password reset functionality
- Role-based access control (RBAC)
- Comprehensive audit logging

### Reporter Portal
- Submit incident reports (anonymous or identified)
- Track report status
- Secure messaging with counsellors
- View notifications
- Anonymous tracking for reports

### Counsellor Portal
- View and manage assigned cases
- Activate reports as cases
- Assign and reassign cases
- Record investigation notes
- Update case status and priority
- Secure messaging with reporters
- View case history

### Coordinator Portal
- Organization-wide case overview
- Assign cases to counsellors
- Monitor counsellor workload
- View analytics and reports
- Access audit logs
- Case coordination

### Shared Features
- Secure file attachments
- Real-time notifications
- Dashboard analytics
- Case history tracking
- Comprehensive audit logs

## Technology Stack

### Frontend
- React.js 18
- Material UI (MUI)
- React Router
- Axios
- Recharts (for analytics)
- Socket.IO Client
- Vite

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- Socket.IO
- JWT
- bcryptjs
- Speakeasy (2FA)
- Nodemailer
- Multer (file uploads)

## Project Structure

```
InciTool project/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── layouts/        # Layout components
│   │   ├── pages/          # Page components
│   │   │   ├── auth/       # Authentication pages
│   │   │   ├── reporter/   # Reporter pages
│   │   │   ├── counsellor/ # Counsellor pages
│   │   │   └── coordinator/# Coordinator pages
│   │   ├── features/       # Feature modules
│   │   ├── services/       # API services
│   │   ├── context/        # React contexts
│   │   ├── routes/         # Route components
│   │   ├── theme/          # MUI theme
│   │   └── utils/          # Utility functions
│   ├── public/             # Static assets
│   ├── package.json
│   └── vite.config.js
├── server/                 # Express backend
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Route controllers
│   │   ├── middleware/     # Express middleware
│   │   ├── models/         # Mongoose models
│   │   ├── routes/         # API routes
│   │   ├── utils/          # Utility functions
│   │   ├── validators/     # Input validators
│   │   ├── sockets/        # Socket.IO setup
│   │   ├── jobs/           # Background jobs
│   │   ├── app.js          # Express app
│   │   └── server.js       # Server entry point
│   ├── uploads/            # File upload directory
│   ├── package.json
│   └── .env.example
├── docs/                   # Documentation
└── README.md
```

## Installation

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (v6 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/incitool
JWT_SECRET=your_jwt_secret_key_change_this_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_FROM=InciTool <noreply@incitool.com>

TWO_FACTOR_ISSUER=InciTool
MAX_FILE_SIZE=5242880
ALLOWED_FILE_TYPES=.pdf,.doc,.docx,.jpg,.jpeg,.png
```

5. Start MongoDB (if not running):
```bash
mongod
```

6. Seed the database (optional):
```bash
npm run seed
```

7. Start the server:
```bash
npm run dev
```

The backend will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to the client directory:
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
```env
VITE_API_URL=http://localhost:5000
VITE_CLIENT_URL=http://localhost:3000
```

5. Start the frontend:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## Demo Credentials

After running the seed script, you can use these demo accounts:

| Role | Email | Password |
|------|-------|----------|
| Reporter | reporter@incitool.com | Password123! |
| Counsellor | counsellor@incitool.com | Password123! |
| Coordinator | coordinator@incitool.com | Password123! |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/verify-email` - Verify email
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password
- `GET /api/auth/profile` - Get user profile
- `PATCH /api/auth/profile` - Update profile
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/2fa/setup` - Setup 2FA
- `POST /api/auth/2fa/verify-setup` - Verify 2FA setup
- `POST /api/auth/2fa/verify-login` - Verify 2FA during login
- `POST /api/auth/2fa/disable` - Disable 2FA

### Reports
- `POST /api/reports` - Create report
- `GET /api/reports` - Get reports (filtered by role)
- `GET /api/reports/:id` - Get report by ID
- `GET /api/reports/tracking/:trackingId` - Get anonymous report by tracking ID

### Cases
- `POST /api/cases` - Create case from report
- `GET /api/cases` - Get cases (filtered by role)
- `GET /api/cases/:id` - Get case details
- `POST /api/cases/:id/assign` - Assign case to counsellor
- `PATCH /api/cases/:id/status` - Update case status/priority
- `POST /api/cases/:id/notes` - Add investigation note
- `POST /api/cases/:id/archive` - Archive case

### Messages
- `POST /api/messages/:caseId` - Send message
- `GET /api/messages/:caseId` - Get case messages
- `PATCH /api/messages/:id/read` - Mark message as read

### Notifications
- `GET /api/notifications` - Get user notifications
- `PATCH /api/notifications/:id/read` - Mark notification as read
- `POST /api/notifications/mark-all-read` - Mark all as read

### Dashboard
- `GET /api/dashboard/reporter` - Reporter dashboard summary
- `GET /api/dashboard/counsellor` - Counsellor dashboard summary
- `GET /api/dashboard/coordinator` - Coordinator dashboard summary
- `GET /api/dashboard/analytics` - Analytics data

### Audit Logs
- `GET /api/audit-logs` - Get audit logs (coordinator only)

### Attachments
- `POST /api/attachments` - Upload file
- `GET /api/attachments/:id` - Download file

## Role Permissions

### Reporter
- Submit incident reports
- View own reports
- Track report status
- Send/receive messages for own cases
- View notifications
- Update profile

### Counsellor
- View all reports
- Activate reports as cases
- View assigned cases
- Assign cases (if authorized)
- Update case status
- Add investigation notes
- Send/receive messages
- View notifications
- Archive completed cases

### Coordinator
- All counsellor permissions
- View all cases
- Assign cases to any counsellor
- Reassign cases
- View counsellor workload
- Access analytics
- View audit logs
- Organization-wide coordination

## Security Considerations

- All passwords are hashed using bcrypt
- JWT tokens expire after 7 days
- 2FA is recommended for all privileged accounts
- Anonymous reports do not expose reporter identity
- Role-based access control on all endpoints
- Comprehensive audit logging
- File upload validation
- Rate limiting on authentication endpoints
- CORS configuration
- Security headers via Helmet

## Development

### Running Tests
```bash
# Backend tests
cd server
npm test

# Frontend tests
cd client
npm test
```

### Building for Production
```bash
# Frontend
cd client
npm run build

# Backend
cd server
npm start
```

## Deployment

### Environment Variables for Production
Make sure to set secure values for:
- `JWT_SECRET` - Use a strong random string
- `MONGODB_URI` - Use production MongoDB connection string
- `SMTP_*` - Configure production email service
- `NODE_ENV=production`

### Recommended Deployment
- Frontend: Vercel, Netlify, or any static hosting
- Backend: Heroku, AWS, DigitalOcean, or any Node.js hosting
- Database: MongoDB Atlas or managed MongoDB instance

## License

This project is for academic purposes.

## Support

For issues or questions, please refer to the documentation in the `docs/` directory.
