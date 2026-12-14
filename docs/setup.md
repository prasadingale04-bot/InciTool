# InciTool Setup Guide

## Prerequisites

Before setting up InciTool, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **MongoDB** (v6 or higher) - [Download](https://www.mongodb.com/try/download/community)
- **npm** (comes with Node.js) or **yarn**
- **Git** (optional, for version control)

## MongoDB Setup

### Windows

1. Download MongoDB Community Server from the official website
2. Run the installer and follow the setup wizard
3. Install MongoDB Compass (optional GUI)
4. MongoDB will start as a Windows service by default
5. Default connection string: `mongodb://localhost:27017`

### macOS

```bash
# Using Homebrew
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community
```

### Linux (Ubuntu/Debian)

```bash
# Import MongoDB public key
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# Add MongoDB repository
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# Update package list
sudo apt-get update

# Install MongoDB
sudo apt-get install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod
```

### MongoDB Atlas (Cloud)

1. Create an account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Create a database user
4. Whitelist your IP address
5. Get the connection string
6. Use the connection string in your `.env` file

## Backend Setup

### 1. Navigate to Server Directory

```bash
cd server
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Create Environment File

```bash
cp .env.example .env
```

### 4. Configure Environment Variables

Edit the `.env` file with your configuration:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/incitool
# For MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/incitool

# JWT Configuration
JWT_SECRET=your_secure_random_secret_key_here
JWT_EXPIRES_IN=7d

# Client Configuration
CLIENT_URL=http://localhost:3000

# Email Configuration (SMTP)
# For Gmail, use App Password: https://support.google.com/accounts/answer/185833
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_FROM=InciTool <noreply@incitool.com>

# Two-Factor Authentication
TWO_FACTOR_ISSUER=InciTool

# File Upload Configuration
MAX_FILE_SIZE=5242880
ALLOWED_FILE_TYPES=.pdf,.doc,.docx,.jpg,.jpeg,.png

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 5. Generate JWT Secret

For security, generate a random JWT secret:

```bash
# Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 6. Start MongoDB

If using local MongoDB:
```bash
# Windows
# MongoDB starts as a service automatically

# macOS/Linux
mongod
```

### 7. Seed Database (Optional)

To populate the database with demo data:

```bash
npm run seed
```

This creates demo accounts:
- Reporter: `reporter@incitool.com` / `Password123!`
- Counsellor: `counsellor@incitool.com` / `Password123!`
- Coordinator: `coordinator@incitool.com` / `Password123!`

### 8. Start Development Server

```bash
npm run dev
```

The backend API will be available at `http://localhost:5000`

## Frontend Setup

### 1. Navigate to Client Directory

```bash
cd client
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Create Environment File

```bash
cp .env.example .env
```

### 4. Configure Environment Variables

Edit the `.env` file:

```env
VITE_API_URL=http://localhost:5000
VITE_CLIENT_URL=http://localhost:3000
```

### 5. Start Development Server

```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## Email Configuration

### Gmail Setup

1. Enable 2FA on your Google Account
2. Generate an App Password:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate a new app password
   - Use this password in `SMTP_PASSWORD`

### Other Email Providers

Configure SMTP settings according to your provider:

**Outlook:**
```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USER=your_email@outlook.com
SMTP_PASSWORD=your_password
```

**SendGrid:**
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=your_sendgrid_api_key
```

## Verification

### Backend Health Check

```bash
curl http://localhost:5000/api/health
```

Expected response:
```json
{
  "status": "OK",
  "message": "InciTool API is running"
}
```

### Frontend Access

Open your browser and navigate to:
```
http://localhost:3000
```

You should see the login page.

## Troubleshooting

### MongoDB Connection Issues

**Error:** `MongooseServerSelectionError`

**Solutions:**
- Ensure MongoDB is running
- Check connection string in `.env`
- Verify MongoDB is accessible on the specified port
- Check firewall settings

### Port Already in Use

**Error:** `EADDRINUSE: address already in use`

**Solutions:**
- Change PORT in `.env` file
- Kill the process using the port:
  ```bash
  # Windows
  netstat -ano | findstr :5000
  taskkill /PID <PID> /F
  
  # macOS/Linux
  lsof -ti:5000 | xargs kill -9
  ```

### Email Not Sending

**Solutions:**
- Verify SMTP credentials
- Check if 2FA is enabled and use App Password for Gmail
- Verify SMTP host and port
- Check firewall settings
- Try a different SMTP provider

### CORS Errors

**Solutions:**
- Ensure `CLIENT_URL` in backend `.env` matches frontend URL
- Check CORS configuration in `server/src/app.js`
- Verify frontend is making requests to correct API URL

### Module Not Found Errors

**Solutions:**
- Run `npm install` in both `server` and `client` directories
- Delete `node_modules` and `package-lock.json`, then reinstall
- Check Node.js version (requires v18+)

## Production Setup

### Backend Production

1. Set `NODE_ENV=production` in environment variables
2. Use production MongoDB instance (MongoDB Atlas recommended)
3. Use strong JWT secret
4. Configure production SMTP service
5. Use process manager (PM2):
   ```bash
   npm install -g pm2
   pm2 start src/server.js --name incitool-api
   pm2 save
   pm2 startup
   ```

### Frontend Production

1. Build the frontend:
   ```bash
   npm run build
   ```

2. Deploy the `dist` folder to:
   - Vercel
   - Netlify
   - AWS S3 + CloudFront
   - Any static hosting service

3. Update `CLIENT_URL` in backend to match production URL

### Database Production

1. Use MongoDB Atlas for production
2. Enable authentication
3. Configure IP whitelisting
4. Enable backup and monitoring
5. Set up connection pooling

### Security Checklist for Production

- [ ] Change all default passwords
- [ ] Use strong JWT secret
- [ ] Enable HTTPS
- [ ] Configure CORS properly
- [ ] Set up firewall rules
- [ ] Enable database backups
- [ ] Configure monitoring
- [ ] Set up logging
- [ ] Review and update dependencies
- [ ] Enable rate limiting

## Next Steps

After successful setup:

1. Create admin/coordinator accounts via seed script or directly in database
2. Configure email service for production
3. Set up monitoring and logging
4. Configure backup strategy
5. Review security settings
6. Test all functionality
7. Deploy to production environment

## Support

For issues or questions:
- Check the [Architecture Documentation](architecture.md)
- Review [API Documentation](api.md)
- See [Security Documentation](security.md)
- Check GitHub issues (if available)
