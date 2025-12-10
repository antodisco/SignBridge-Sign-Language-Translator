const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Utility to normalize instructions field which may be JSON string or already an object
const normalizeInstructions = (value) => {
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return []; }
  }
  return value ?? [];
};

// Get user's translation history
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20, folder_id, is_favorite } = req.query;
    const userId = req.user.id;
    const pageNum = Number.isFinite(Number(page)) && Number(page) > 0 ? parseInt(page) : 1;
    const limitNum = Number.isFinite(Number(limit)) && Number(limit) > 0 ? parseInt(limit) : 20;
    const offsetNum = (pageNum - 1) * limitNum;

    let query = `
      SELECT id, original_text, sign_language_text, instructions, 
             audio_url, is_favorite, practice_count, folder_id, 
             created_at, updated_at
      FROM translations 
      WHERE user_id = ?
    `;
    const queryParams = [userId];

    // Add filters
    if (folder_id) {
      query += ' AND folder_id = ?';
      queryParams.push(folder_id);
    }

    if (is_favorite !== undefined) {
      query += ' AND is_favorite = ?';
      queryParams.push(is_favorite === 'true');
    }

    // Append pagination (injecting sanitized integers to avoid prepared statement issues)
    query += ` ORDER BY created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

    const [translations] = await pool.execute(query, queryParams);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM translations WHERE user_id = ?';
    const countParams = [userId];

    if (folder_id) {
      countQuery += ' AND folder_id = ?';
      countParams.push(folder_id);
    }

    if (is_favorite !== undefined) {
      countQuery += ' AND is_favorite = ?';
      countParams.push(is_favorite === 'true');
    }

    const [countResult] = await pool.execute(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      success: true,
      data: {
        translations: translations.map(t => ({
          ...t,
          instructions: normalizeInstructions(t.instructions),
          created_at: new Date(t.created_at),
          updated_at: new Date(t.updated_at)
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get translations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Save new translation
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      originalText,
      signLanguageText,
      instructions,
      audioUrl,
      folderId
    } = req.body;

    // Validate required fields
    if (!originalText || !signLanguageText || !instructions) {
      return res.status(400).json({
        success: false,
        message: 'Original text, sign language text, and instructions are required'
      });
    }

    const userId = req.user.id;

    const [result] = await pool.execute(
      `INSERT INTO translations 
       (user_id, original_text, sign_language_text, instructions, audio_url, folder_id) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        originalText,
        signLanguageText,
        JSON.stringify(instructions),
        audioUrl || null,
        folderId || null
      ]
    );

    // Get the created translation
    const [translations] = await pool.execute(
      'SELECT * FROM translations WHERE id = ?',
      [result.insertId]
    );

    const translation = translations[0];

    res.status(201).json({
      success: true,
      message: 'Translation saved successfully',
      data: {
        translation: {
          ...translation,
          instructions: normalizeInstructions(translation.instructions),
          created_at: new Date(translation.created_at),
          updated_at: new Date(translation.updated_at)
        }
      }
    });

  } catch (error) {
    console.error('Save translation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update translation
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const translationId = req.params.id;
    const userId = req.user.id;
    const {
      isFavorite,
      practiceCount,
      folderId
    } = req.body;

    // Verify translation belongs to user
    const [existing] = await pool.execute(
      'SELECT id FROM translations WHERE id = ? AND user_id = ?',
      [translationId, userId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Translation not found'
      });
    }

    const updateFields = [];
    const updateValues = [];

    if (isFavorite !== undefined) {
      updateFields.push('is_favorite = ?');
      updateValues.push(isFavorite);
    }

    if (practiceCount !== undefined) {
      updateFields.push('practice_count = ?');
      updateValues.push(practiceCount);
    }

    if (folderId !== undefined) {
      updateFields.push('folder_id = ?');
      updateValues.push(folderId);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    updateValues.push(translationId);

    await pool.execute(
      `UPDATE translations SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );

    // Get updated translation
    const [translations] = await pool.execute(
      'SELECT * FROM translations WHERE id = ?',
      [translationId]
    );

    const translation = translations[0];

    res.json({
      success: true,
      message: 'Translation updated successfully',
      data: {
        translation: {
          ...translation,
          instructions: JSON.parse(translation.instructions),
          created_at: new Date(translation.created_at),
          updated_at: new Date(translation.updated_at)
        }
      }
    });

  } catch (error) {
    console.error('Update translation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete translation
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const translationId = req.params.id;
    const userId = req.user.id;

    // Verify translation belongs to user
    const [existing] = await pool.execute(
      'SELECT id FROM translations WHERE id = ? AND user_id = ?',
      [translationId, userId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Translation not found'
      });
    }

    await pool.execute(
      'DELETE FROM translations WHERE id = ?',
      [translationId]
    );

    res.json({
      success: true,
      message: 'Translation deleted successfully'
    });

  } catch (error) {
    console.error('Delete translation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get translation statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [stats] = await pool.execute(`
      SELECT 
        COUNT(*) as total_translations,
        COUNT(CASE WHEN is_favorite = 1 THEN 1 END) as favorite_translations,
        COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 END) as recent_translations,
        AVG(practice_count) as avg_practice_count
      FROM translations 
      WHERE user_id = ?
    `, [userId]);

    const [recentActivity] = await pool.execute(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM translations 
      WHERE user_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `, [userId]);

    res.json({
      success: true,
      data: {
        stats: stats[0],
        recentActivity
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
