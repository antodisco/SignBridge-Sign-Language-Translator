const mysql = require('mysql2/promise');
require('dotenv').config();

const viewDatabaseData = async () => {
  let connection;
  
  try {
    // Connect to database
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'signbridge'
    });

    console.log('🔍 Viewing Database Data...\n');

    // View users
    console.log('👥 USERS:');
    console.log('='.repeat(50));
    const [users] = await connection.execute('SELECT id, name, email, created_at FROM users');
    if (users.length === 0) {
      console.log('No users found.');
    } else {
      users.forEach(user => {
        console.log(`ID: ${user.id} | Name: ${user.name} | Email: ${user.email} | Created: ${user.created_at}`);
      });
    }
    console.log('');

    // View translations
    console.log('📝 TRANSLATIONS:');
    console.log('='.repeat(50));
    const [translations] = await connection.execute(`
      SELECT 
        t.id,
        u.name as user_name,
        t.original_text,
        t.sign_language_text,
        t.is_favorite,
        t.practice_count,
        t.created_at
      FROM translations t
      LEFT JOIN users u ON t.user_id = u.id
      ORDER BY t.created_at DESC
    `);
    
    if (translations.length === 0) {
      console.log('No translations found.');
    } else {
      translations.forEach(translation => {
        console.log(`ID: ${translation.id} | User: ${translation.user_name || 'Unknown'} | Original: "${translation.original_text}" | Sign: "${translation.sign_language_text}" | Favorite: ${translation.is_favorite} | Practice: ${translation.practice_count} | Created: ${translation.created_at}`);
      });
    }
    console.log('');

    // View learned words
    console.log('📚 LEARNED WORDS:');
    console.log('='.repeat(50));
    const [learnedWords] = await connection.execute(`
      SELECT 
        lw.id,
        u.name as user_name,
        lw.word,
        lw.category,
        lw.difficulty,
        lw.learned_at
      FROM learned_words lw
      LEFT JOIN users u ON lw.user_id = u.id
      ORDER BY lw.learned_at DESC
    `);
    
    if (learnedWords.length === 0) {
      console.log('No learned words found.');
    } else {
      learnedWords.forEach(word => {
        console.log(`ID: ${word.id} | User: ${word.user_name || 'Unknown'} | Word: "${word.word}" | Category: ${word.category || 'N/A'} | Difficulty: ${word.difficulty} | Learned: ${word.learned_at}`);
      });
    }
    console.log('');

    // View user sessions
    console.log('🔐 USER SESSIONS:');
    console.log('='.repeat(50));
    const [sessions] = await connection.execute(`
      SELECT 
        us.id,
        u.name as user_name,
        us.expires_at,
        us.created_at
      FROM user_sessions us
      LEFT JOIN users u ON us.user_id = u.id
      ORDER BY us.created_at DESC
    `);
    
    if (sessions.length === 0) {
      console.log('No active sessions found.');
    } else {
      sessions.forEach(session => {
        console.log(`ID: ${session.id} | User: ${session.user_name || 'Unknown'} | Expires: ${session.expires_at} | Created: ${session.created_at}`);
      });
    }
    console.log('');

    // View translation folders
    console.log('📁 TRANSLATION FOLDERS:');
    console.log('='.repeat(50));
    const [folders] = await connection.execute(`
      SELECT 
        tf.id,
        u.name as user_name,
        tf.name,
        tf.description,
        tf.color,
        tf.created_at
      FROM translation_folders tf
      LEFT JOIN users u ON tf.user_id = u.id
      ORDER BY tf.created_at DESC
    `);
    
    if (folders.length === 0) {
      console.log('No translation folders found.');
    } else {
      folders.forEach(folder => {
        console.log(`ID: ${folder.id} | User: ${folder.user_name || 'Unknown'} | Name: "${folder.name}" | Description: ${folder.description || 'N/A'} | Color: ${folder.color} | Created: ${folder.created_at}`);
      });
    }

    // Summary
    console.log('\n📊 SUMMARY:');
    console.log('='.repeat(50));
    const [userCount] = await connection.execute('SELECT COUNT(*) as count FROM users');
    const [translationCount] = await connection.execute('SELECT COUNT(*) as count FROM translations');
    const [learnedWordCount] = await connection.execute('SELECT COUNT(*) as count FROM learned_words');
    const [sessionCount] = await connection.execute('SELECT COUNT(*) as count FROM user_sessions');
    const [folderCount] = await connection.execute('SELECT COUNT(*) as count FROM translation_folders');
    
    console.log(`Total Users: ${userCount[0].count}`);
    console.log(`Total Translations: ${translationCount[0].count}`);
    console.log(`Total Learned Words: ${learnedWordCount[0].count}`);
    console.log(`Total Sessions: ${sessionCount[0].count}`);
    console.log(`Total Folders: ${folderCount[0].count}`);

  } catch (error) {
    console.error('❌ Error viewing database data:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

// Run the script
viewDatabaseData();
