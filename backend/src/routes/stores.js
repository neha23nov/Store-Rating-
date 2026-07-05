const express = require('express');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

const SORTABLE_COLUMNS = new Set(['name', 'email', 'address', 'overall_rating']);

// GET /api/stores?search=&sortBy=&sortDir=
// Available to any authenticated user. Includes overall rating and,
// for normal users, the rating they personally submitted (if any).
router.get('/', authenticate, async (req, res) => {
  try {
    const { search = '', sortBy = 'name', sortDir = 'asc' } = req.query;
    const col = SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'name';
    const dir = sortDir.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    const orderCol = col === 'overall_rating' ? 'overall_rating' : `s.${col}`;

    const params = [req.user.id, `%${search}%`, `%${search}%`];
    const result = await db.query(
      `SELECT
         s.id, s.name, s.email, s.address,
         COALESCE(ROUND(AVG(r.rating), 2), 0) AS overall_rating,
         COUNT(r.id) AS rating_count,
         ur.rating AS my_rating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       LEFT JOIN ratings ur ON ur.store_id = s.id AND ur.user_id = ?
       WHERE s.name LIKE ? OR s.address LIKE ?
       GROUP BY s.id, ur.rating
       ORDER BY ${orderCol} ${dir}`,
      params
    );

    res.json({ stores: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch stores.' });
  }
});

// Store owner dashboard: raters for their store + average rating.
router.get('/owner/dashboard', authenticate, authorize('STORE_OWNER'), async (req, res) => {
  try {
    const storeResult = await db.query('SELECT id, name, email, address FROM stores WHERE owner_id = ?', [req.user.id]);
    const store = storeResult.rows[0];
    if (!store) {
      return res.status(404).json({ message: 'No store is currently associated with your account.' });
    }

    const avgResult = await db.query(
      `SELECT COALESCE(ROUND(AVG(rating), 2), 0) AS average_rating, COUNT(*) AS rating_count
       FROM ratings WHERE store_id = ?`,
      [store.id]
    );

    const ratersResult = await db.query(
      `SELECT u.id, u.name, u.email, u.address, r.rating, r.updated_at
       FROM ratings r
       JOIN users u ON u.id = r.user_id
       WHERE r.store_id = ?
       ORDER BY r.updated_at DESC`,
      [store.id]
    );

    res.json({
      store,
      averageRating: avgResult.rows[0].average_rating,
      ratingCount: avgResult.rows[0].rating_count,
      raters: ratersResult.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch store owner dashboard.' });
  }
});

module.exports = router;
