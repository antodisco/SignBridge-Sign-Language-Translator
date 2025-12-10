// Simple database connection test
const mysql = require('mysql2/promise');
require('dotenv').config();

async function testConnection() {
  console.log('🧪 Testing Database Connection...\n');
  
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'signbridge'
  };

  console.log('Configuration:');
  console.log(`  Host: ${config.host}`);
  console.log(`  Port: ${config.port}`);
  console.log(`  User: ${config.user}`);
  console.log(`  Password: ${config.password ? '***set***' : 'NOT SET'}`);
  console.log(`  Database: ${config.database}\n`);

  try {
    const connection = await mysql.createConnection(config);
    console.log('✅ SUCCESS: Database connection established!');
    
    // Test a simple query
    const [rows] = await connection.execute('SELECT 1 as test');
    console.log('✅ SUCCESS: Query executed successfully');
    
    await connection.end();
    console.log('✅ SUCCESS: Connection closed properly');
    
  } catch (error) {
    console.log('❌ ERROR: Database connection failed');
    console.log(`   Error: ${error.message}`);
    console.log(`   Code: ${error.code}\n`);
    
    // Provide specific solutions based on error code
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 SOLUTION: MySQL server is not running');
      console.log('   - Start MySQL service');
      console.log('   - Check if MySQL is installed');
      console.log('   - Verify the host and port settings');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('💡 SOLUTION: Invalid username or password');
      console.log('   - Check your .env file');
      console.log('   - Verify MySQL credentials');
      console.log('   - Try: mysql -u root -p');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('💡 SOLUTION: Database does not exist');
      console.log('   - Run: npm run init-db');
      console.log('   - Or create database manually');
    } else {
      console.log('💡 SOLUTION: Check your MySQL installation and configuration');
    }
  }
}

testConnection().catch(console.error);
