const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up SignBridge Backend...\n');

// Check if .env file exists
const envPath = path.join(__dirname, '..', '.env');
if (!fs.existsSync(envPath)) {
  console.log('📝 Creating .env file...');
  const envContent = `# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=signbridge

# Server Configuration
PORT=5000
NODE_ENV=development

# JWT Secret for authentication
JWT_SECRET=signbridge_super_secret_jwt_key_2024

# CORS Configuration
FRONTEND_URL=http://localhost:5173`;

  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env file created');
} else {
  console.log('✅ .env file already exists');
}

// Install dependencies
console.log('\n📦 Installing dependencies...');
try {
  execSync('npm install', { stdio: 'inherit', cwd: path.join(__dirname, '..') });
  console.log('✅ Dependencies installed successfully');
} catch (error) {
  console.error('❌ Failed to install dependencies:', error.message);
  process.exit(1);
}

// Initialize database
console.log('\n🗄️  Initializing database...');
try {
  execSync('npm run init-db', { stdio: 'inherit', cwd: path.join(__dirname, '..') });
  console.log('✅ Database initialized successfully');
} catch (error) {
  console.error('❌ Failed to initialize database:', error.message);
  console.log('\n💡 Make sure MySQL is running and your database credentials are correct in .env file');
  process.exit(1);
}

console.log('\n🎉 Backend setup completed successfully!');
console.log('\n📋 Next steps:');
console.log('   1. Make sure MySQL is running');
console.log('   2. Update database credentials in .env file if needed');
console.log('   3. Start the backend server: npm run dev');
console.log('   4. The API will be available at http://localhost:5000');
console.log('   5. Update your frontend to connect to the backend API');
