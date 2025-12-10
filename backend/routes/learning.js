const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get user's learned words
router.get('/learned-words', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [learnedWords] = await pool.execute(`
      SELECT word, category, difficulty, learned_at
      FROM learned_words 
      WHERE user_id = ?
      ORDER BY learned_at DESC
    `, [userId]);

    res.json({
      success: true,
      data: {
        learnedWords: learnedWords.map(word => ({
          ...word,
          learned_at: new Date(word.learned_at)
        }))
      }
    });

  } catch (error) {
    console.error('Get learned words error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Add learned word
router.post('/learned-words', authenticateToken, async (req, res) => {
  try {
    const { word, category, difficulty } = req.body;
    const userId = req.user.id;

    if (!word) {
      return res.status(400).json({
        success: false,
        message: 'Word is required'
      });
    }

    // Check if word is already learned
    const [existing] = await pool.execute(
      'SELECT id FROM learned_words WHERE user_id = ? AND word = ?',
      [userId, word]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Word already learned'
      });
    }

    await pool.execute(
      'INSERT INTO learned_words (user_id, word, category, difficulty) VALUES (?, ?, ?, ?)',
      [userId, word, category || null, difficulty || 'beginner']
    );

    res.status(201).json({
      success: true,
      message: 'Word marked as learned'
    });

  } catch (error) {
    console.error('Add learned word error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Remove learned word
router.delete('/learned-words/:word', authenticateToken, async (req, res) => {
  try {
    const { word } = req.params;
    const userId = req.user.id;

    const [result] = await pool.execute(
      'DELETE FROM learned_words WHERE user_id = ? AND word = ?',
      [userId, word]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Learned word not found'
      });
    }

    res.json({
      success: true,
      message: 'Word removed from learned list'
    });

  } catch (error) {
    console.error('Remove learned word error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get learning progress statistics
router.get('/progress', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [progress] = await pool.execute(`
      SELECT 
        COUNT(*) as total_learned,
        COUNT(CASE WHEN difficulty = 'beginner' THEN 1 END) as beginner_words,
        COUNT(CASE WHEN difficulty = 'intermediate' THEN 1 END) as intermediate_words,
        COUNT(CASE WHEN difficulty = 'advanced' THEN 1 END) as advanced_words,
        COUNT(CASE WHEN learned_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 END) as recent_learning
      FROM learned_words 
      WHERE user_id = ?
    `, [userId]);

    const [learningTimeline] = await pool.execute(`
      SELECT DATE(learned_at) as date, COUNT(*) as words_learned
      FROM learned_words 
      WHERE user_id = ? AND learned_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY DATE(learned_at)
      ORDER BY date DESC
    `, [userId]);

    const [categoryStats] = await pool.execute(`
      SELECT category, COUNT(*) as count
      FROM learned_words 
      WHERE user_id = ? AND category IS NOT NULL
      GROUP BY category
      ORDER BY count DESC
    `, [userId]);

    res.json({
      success: true,
      data: {
        progress: progress[0],
        learningTimeline,
        categoryStats
      }
    });

  } catch (error) {
    console.error('Get learning progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get available learning words (not yet learned)
router.get('/available-words', authenticateToken, async (req, res) => {
  try {
    const { category, difficulty, limit = 50 } = req.query;
    const userId = req.user.id;

    // This would typically come from a predefined words database
    // For now, we'll return a basic structure
    const availableWords = [
      { word: 'HELLO', category: 'Greetings', difficulty: 'beginner' },
      { word: 'THANK YOU', category: 'Greetings', difficulty: 'beginner' },
      { word: 'PLEASE', category: 'Greetings', difficulty: 'beginner' },
      { word: 'YES', category: 'Responses', difficulty: 'beginner' },
      { word: 'NO', category: 'Responses', difficulty: 'beginner' },
      { word: 'WATER', category: 'Basic Needs', difficulty: 'beginner' },
      { word: 'HELP', category: 'Basic Needs', difficulty: 'beginner' },
      { word: 'FAMILY', category: 'People', difficulty: 'intermediate' },
      { word: 'LOVE', category: 'Emotions', difficulty: 'intermediate' },
      { word: 'HAPPY', category: 'Emotions', difficulty: 'beginner' },
      { word: 'SAD', category: 'Emotions', difficulty: 'beginner' },
      { word: 'ANGRY', category: 'Emotions', difficulty: 'intermediate' },
      { word: 'EAT', category: 'Daily', difficulty: 'beginner' },
      { word: 'DRINK', category: 'Daily', difficulty: 'beginner' },
      { word: 'TIRED', category: 'Emotions', difficulty: 'beginner' },
      { word: 'SURPRISED', category: 'Emotions', difficulty: 'intermediate' },
      { word: 'BATHROOM', category: 'Daily', difficulty: 'beginner' },
      { word: 'WHERE', category: 'Questions', difficulty: 'beginner' },
      { word: 'WHO', category: 'Questions', difficulty: 'beginner' },
      { word: 'WHAT', category: 'Questions', difficulty: 'beginner' },
      { word: 'UNDERSTAND', category: 'Communication', difficulty: 'advanced' }
    ];

    // Filter out already learned words
    const [learnedWords] = await pool.execute(
      'SELECT word FROM learned_words WHERE user_id = ?',
      [userId]
    );

    const learnedWordSet = new Set(learnedWords.map(w => w.word));
    let filteredWords = availableWords.filter(w => !learnedWordSet.has(w.word));

    // Apply filters
    if (category) {
      filteredWords = filteredWords.filter(w => w.category === category);
    }

    if (difficulty) {
      filteredWords = filteredWords.filter(w => w.difficulty === difficulty);
    }

    // Limit results
    filteredWords = filteredWords.slice(0, parseInt(limit));

    res.json({
      success: true,
      data: {
        words: filteredWords,
        total: filteredWords.length
      }
    });

  } catch (error) {
    console.error('Get available words error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
