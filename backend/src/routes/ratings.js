const express = require('express');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { validateRating } = require('../utils/validators');

const router = express.Router();

// Normal users submit or update (upsert) their rating for a store.
router.post('/', authenticate, authorize('NORMAL'), async (req, res) => {
  try {
    const { storeId, rating } = req.body;
    const ratingErr = validateRating(rating);
    if (ratingErr) return res.status(400).json({ message: ratingErr });

    const storeCheck = await db.query('SELECT id FROM stores WHERE id = ?', [storeId]);
    if (storeCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Store not found.' });
    }

    await db.query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), updated_at = NOW()`,
      [req.user.id, storeId, rating]
    );

    const result = await db.query(
      'SELECT id, user_id, store_id, rating FROM ratings WHERE user_id = ? AND store_id = ?',
      [req.user.id, storeId]
    );

    res.status(200).json({ rating: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to submit rating.' });
  }
});

module.exports = router;
