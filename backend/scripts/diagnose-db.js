const mysql = require('mysql2/promise');
require('dotenv').config();

const diagnoseDatabase = async () => {
  console.log('🔍 Diagnosing Database Connection Issues...\n');
  
  // Display current configuration
  console.log('📋 Current Configuration:');
  console.log(`   Host: ${process.env.DB_HOST || 'localhost'}`);
  console.log(`   Port: ${process.env.DB_PORT || 3306}`);
  console.log(`   User: ${process.env.DB_USER || 'root'}`);
  console.log(`   Password: ${process.env.DB_PASSWORD ? '***set***' : 'NOT SET'}`);
  console.log(`   Database: ${process.env.DB_NAME || 'signbridge'}\n`);

  // Test 1: Basic MySQL connection (without database)
  console.log('🧪 Test 1: Basic MySQL Server Connection...');
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });
    
    console.log('✅ MySQL server is accessible');
    await connection.end();
  } catch (error) {
    console.log('❌ MySQL server connection failed:', error.message);
    console.log('\n💡 Possible solutions:');
    console.log('   1. Make sure MySQL is installed and running');
    console.log('   2. Check if MySQL service is started');
    console.log('   3. Verify host and port settings');
    console.log('   4. Check if MySQL is listening on the correct port');
    return;
  }

  // Test 2: Check if database exists
  console.log('\n🧪 Test 2: Database Existence Check...');
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    const [databases] = await connection.execute('SHOW DATABASES');
    const dbExists = databases.some(db => db.Database === (process.env.DB_NAME || 'signbridge'));
    
    if (dbExists) {
      console.log('✅ Database exists');
    } else {
      console.log('❌ Database does not exist');
      console.log('\n💡 Solution: Run "npm run init-db" to create the database');
    }
    
    await connection.end();
  } catch (error) {
    console.log('❌ Database check failed:', error.message);
  }

  // Test 3: Full connection with database
  console.log('\n🧪 Test 3: Full Database Connection...');
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'signbridge'
    });
    
    console.log('✅ Full database connection successful');
    
    // Check tables
    const [tables] = await connection.execute('SHOW TABLES');
    if (tables.length > 0) {
      console.log(`✅ Found ${tables.length} tables:`, tables.map(t => Object.values(t)[0]).join(', '));
    } else {
      console.log('⚠️  No tables found - database needs initialization');
    }
    
    await connection.end();
  } catch (error) {
    console.log('❌ Full database connection failed:', error.message);
    console.log('\n💡 Possible solutions:');
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('   1. Check username and password');
      console.log('   2. Verify user has proper permissions');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('   1. Database does not exist - run "npm run init-db"');
    } else {
      console.log('   1. Check database configuration');
      console.log('   2. Verify MySQL server status');
    }
  }

  // Test 4: Connection pool test
  console.log('\n🧪 Test 4: Connection Pool Test...');
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'signbridge',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    const connection = await pool.getConnection();
    console.log('✅ Connection pool working correctly');
    connection.release();
    await pool.end();
  } catch (error) {
    console.log('❌ Connection pool failed:', error.message);
  }

  console.log('\n📋 Diagnosis Complete!');
};

// Run diagnosis if this script is executed directly
if (require.main === module) {
  diagnoseDatabase().catch(console.error);
}

module.exports = { diagnoseDatabase };
