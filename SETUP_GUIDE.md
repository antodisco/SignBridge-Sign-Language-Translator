# SignBridge Backend Setup Guide

This guide will help you set up the SignBridge backend with MySQL database to store user login information and translation details.

## Prerequisites

Before starting, make sure you have the following installed:

1. **Node.js** (version 16 or higher)
2. **MySQL** (version 8.0 or higher)
3. **npm** (comes with Node.js)

## Quick Setup

### 1. Install Backend Dependencies

```bash
cd backend
npm install
```

### 2. Configure Database

Create a `.env` file in the `backend` directory with your MySQL credentials:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=signbridge

# Server Configuration
PORT=5000
NODE_ENV=development

# JWT Secret for authentication
JWT_SECRET=your_super_secret_jwt_key_here

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

### 3. Initialize Database

```bash
npm run init-db
```

This will create the `signbridge` database and all necessary tables.

### 4. Start the Backend Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The backend API will be available at `http://localhost:5000`

## Database Schema

The backend creates the following tables:

### `users` table
- Stores user account information
- Fields: id, email, password_hash, name, preferences, created_at, updated_at

### `translations` table
- Stores translation history and details
- Fields: id, user_id, original_text, sign_language_text, instructions, audio_url, is_favorite, practice_count, folder_id, created_at, updated_at

### `learned_words` table
- Tracks user learning progress
- Fields: id, user_id, word, category, difficulty, learned_at

### `user_sessions` table
- Manages user authentication sessions
- Fields: id, user_id, session_token, expires_at, created_at

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile (requires auth)
- `PUT /api/auth/profile` - Update user profile (requires auth)

### Translations
- `GET /api/translations` - Get user's translation history (requires auth)
- `POST /api/translations` - Save new translation (requires auth)
- `PUT /api/translations/:id` - Update translation (requires auth)
- `DELETE /api/translations/:id` - Delete translation (requires auth)
- `GET /api/translations/stats` - Get translation statistics (requires auth)

### Learning
- `GET /api/learning/learned-words` - Get learned words (requires auth)
- `POST /api/learning/learned-words` - Mark word as learned (requires auth)
- `DELETE /api/learning/learned-words/:word` - Remove learned word (requires auth)
- `GET /api/learning/progress` - Get learning progress (requires auth)
- `GET /api/learning/available-words` - Get available words to learn (requires auth)

## Frontend Integration

The frontend has been updated to use the backend API instead of localStorage. The main changes include:

1. **API Service**: Created `src/services/api.ts` to handle all API communications
2. **Authentication**: Updated login/register to use backend authentication
3. **Data Storage**: All user data, translations, and learning progress are now stored in the database
4. **Error Handling**: Added proper error handling for API failures

## Testing the Setup

### 1. Test Database Connection

Visit `http://localhost:5000/health` to check if the backend is running.

### 2. Test User Registration

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }'
```

### 3. Test User Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check if MySQL is running
   - Verify database credentials in `.env` file
   - Ensure the database user has proper permissions

2. **Port Already in Use**
   - Change the PORT in `.env` file
   - Or stop the process using the port

3. **CORS Issues**
   - Make sure FRONTEND_URL in `.env` matches your frontend URL
   - Check if the frontend is running on the correct port

### Reset Database

To reset the database and start fresh:

```bash
# Drop and recreate database
mysql -u root -p -e "DROP DATABASE IF EXISTS signbridge; CREATE DATABASE signbridge;"

# Reinitialize
npm run init-db
```

## Production Deployment

For production deployment:

1. Set `NODE_ENV=production` in `.env`
2. Use a strong, unique `JWT_SECRET`
3. Configure proper database credentials
4. Set up SSL/HTTPS
5. Use a process manager like PM2
6. Set up proper logging and monitoring

## Security Features

The backend includes several security features:

- **Password Hashing**: Uses bcryptjs for secure password storage
- **JWT Authentication**: Secure token-based authentication
- **Rate Limiting**: Prevents abuse with request rate limiting
- **CORS Protection**: Configurable cross-origin resource sharing
- **Input Validation**: Validates all input data
- **SQL Injection Protection**: Uses parameterized queries

## Support

If you encounter any issues:

1. Check the console logs for error messages
2. Verify all prerequisites are installed
3. Ensure MySQL is running and accessible
4. Check the `.env` file configuration
5. Review the API documentation in `backend/README.md`

The backend is now ready to store and manage all user login information and translation details in a MySQL database!
