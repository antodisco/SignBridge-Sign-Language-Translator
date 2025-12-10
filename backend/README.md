# SignBridge Backend API

This is the backend API for the SignBridge sign language translation application. It provides user authentication, translation storage, and learning progress tracking using MySQL database.

## Features

- **User Authentication**: Register, login, and profile management
- **Translation Storage**: Save and retrieve translation history
- **Learning Progress**: Track learned words and progress
- **RESTful API**: Clean API endpoints with proper error handling
- **Security**: JWT authentication, rate limiting, and CORS protection

## Database Schema

### Users Table
- `id` - Primary key
- `email` - Unique email address
- `password_hash` - Bcrypt hashed password
- `name` - User's full name
- `preferences` - JSON object with user preferences
- `created_at` - Account creation timestamp
- `updated_at` - Last update timestamp

### Translations Table
- `id` - Primary key
- `user_id` - Foreign key to users table
- `original_text` - Original input text
- `sign_language_text` - Translated sign language text
- `instructions` - JSON array of sign instructions
- `audio_url` - Optional audio file URL
- `is_favorite` - Boolean flag for favorites
- `practice_count` - Number of practice sessions
- `folder_id` - Optional folder organization
- `created_at` - Translation timestamp
- `updated_at` - Last update timestamp

### Learned Words Table
- `id` - Primary key
- `user_id` - Foreign key to users table
- `word` - The learned word
- `category` - Word category (e.g., "Greetings")
- `difficulty` - Learning difficulty level
- `learned_at` - When the word was learned

## Setup Instructions

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Configure Environment
Create a `.env` file in the backend directory:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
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

### 4. Start the Server
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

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

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Error Handling

The API returns consistent error responses:
```json
{
  "success": false,
  "message": "Error description"
}
```

## Development

The server runs on `http://localhost:5000` by default. The frontend should be configured to make API calls to this URL.

## Production Deployment

1. Set `NODE_ENV=production` in your environment
2. Use a strong, unique `JWT_SECRET`
3. Configure proper database credentials
4. Set up SSL/HTTPS for security
5. Use a process manager like PM2 for production
