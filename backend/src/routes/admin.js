const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const {
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
} = require('../utils/validators');

const router = express.Router();
router.use(authenticate, authorize('ADMIN'));

const USER_SORTABLE = new Set(['name', 'email', 'address', 'role']);
const STORE_SORTABLE = new Set(['name', 'email', 'address', 'overall_rating']);


router.get('/dashboard', async (req, res) => {
  try {
    const [usersCount, storesCount, ratingsCount] = await Promise.all([
      db.query('SELECT COUNT(*) AS count FROM users'),
      db.query('SELECT COUNT(*) AS count FROM stores'),
      db.query('SELECT COUNT(*) AS count FROM ratings'),
    ]);
    res.json({
      totalUsers: Number(usersCount.rows[0].count),
      totalStores: Number(storesCount.rows[0].count),
      totalRatings: Number(ratingsCount.rows[0].count),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch dashboard stats.' });
  }
});


router.post('/users', async (req, res) => {
  try {
    const { name, email, password, address, role } = req.body;
    const allowedRoles = ['ADMIN', 'NORMAL', 'STORE_OWNER'];
    const errors = {};
    const nameErr = validateName(name);
    const emailErr = validateEmail(email);
    const addressErr = validateAddress(address);
    const passwordErr = validatePassword(password);
    if (nameErr) errors.name = nameErr;
    if (emailErr) errors.email = emailErr;
    if (addressErr) errors.address = addressErr;
    if (passwordErr) errors.password = passwordErr;
    if (!allowedRoles.includes(role)) errors.role = 'Role must be one of ADMIN, NORMAL, STORE_OWNER.';
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'A user with this email already exists.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const insertResult = await db.query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES (?, ?, ?, ?, ?)`,
      [name.trim(), normalizedEmail, hash, address.trim(), role]
    );
    res.status(201).json({
      user: {
        id: insertResult.rows.insertId,
        name: name.trim(),
        email: normalizedEmail,
        address: address.trim(),
        role,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create user.' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const { name = '', email = '', address = '', role = '', sortBy = 'name', sortDir = 'asc' } = req.query;
    const col = USER_SORTABLE.has(sortBy) ? sortBy : 'name';
    const dir = sortDir.toLowerCase() === 'desc' ? 'DESC' : 'ASC';

    const params = [`%${name}%`, `%${email}%`, `%${address}%`];
    let whereClause = 'WHERE name LIKE ? AND email LIKE ? AND address LIKE ?';
    if (role) {
      params.push(role);
      whereClause += ' AND role = ?';
    }

    const result = await db.query(
      `SELECT id, name, email, address, role FROM users ${whereClause} ORDER BY ${col} ${dir}`,
      params
    );
    res.json({ users: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch users.' });
  }
});

router.get('/users/:id', async (req, res) => {
  try {
    const result = await db.query('SELECT id, name, email, address, role FROM users WHERE id = ?', [req.params.id]);
    const user = result.rows[0];
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (user.role === 'STORE_OWNER') {
      const storeResult = await db.query(
        `SELECT s.id, s.name, COALESCE(ROUND(AVG(r.rating), 2), 0) AS rating
         FROM stores s LEFT JOIN ratings r ON r.store_id = s.id
         WHERE s.owner_id = ? GROUP BY s.id`,
        [user.id]
      );
      user.store = storeResult.rows[0] || null;
      user.rating = storeResult.rows[0] ? storeResult.rows[0].rating : null;
    }

    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch user.' });
  }
});


router.post('/stores', async (req, res) => {
  try {
    const { name, email, address, ownerId } = req.body;
    const errors = {};
    if (!name || name.trim().length === 0 || name.length > 60) errors.name = 'Store name is required (max 60 characters).';
    const emailErr = validateEmail(email);
    const addressErr = validateAddress(address);
    if (emailErr) errors.email = emailErr;
    if (addressErr) errors.address = addressErr;

    if (ownerId) {
      const ownerResult = await db.query('SELECT id, role FROM users WHERE id = ?', [ownerId]);
      const owner = ownerResult.rows[0];
      if (!owner) errors.ownerId = 'Selected store owner does not exist.';
      else if (owner.role !== 'STORE_OWNER') errors.ownerId = 'Selected user is not a Store Owner.';
    }
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: 'Validation failed.', errors });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db.query('SELECT id FROM stores WHERE email = ?', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'A store with this email already exists.' });
    }

    const insertResult = await db.query(
      `INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)`,
      [name.trim(), normalizedEmail, address.trim(), ownerId || null]
    );
    res.status(201).json({
      store: {
        id: insertResult.rows.insertId,
        name: name.trim(),
        email: normalizedEmail,
        address: address.trim(),
        owner_id: ownerId || null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create store.' });
  }
});

router.get('/stores', async (req, res) => {
  try {
    const { name = '', email = '', address = '', sortBy = 'name', sortDir = 'asc' } = req.query;
    const col = STORE_SORTABLE.has(sortBy) ? sortBy : 'name';
    const dir = sortDir.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    const orderCol = col === 'overall_rating' ? 'overall_rating' : `s.${col}`;

    const result = await db.query(
      `SELECT s.id, s.name, s.email, s.address,
              COALESCE(ROUND(AVG(r.rating), 2), 0) AS overall_rating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE s.name LIKE ? AND s.email LIKE ? AND s.address LIKE ?
       GROUP BY s.id
       ORDER BY ${orderCol} ${dir}`,
      [`%${name}%`, `%${email}%`, `%${address}%`]
    );
    res.json({ stores: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch stores.' });
  }
});


router.get('/store-owners', async (req, res) => {
  try {
    const result = await db.query("SELECT id, name, email FROM users WHERE role = 'STORE_OWNER' ORDER BY name");
    res.json({ storeOwners: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch store owners.' });
  }
});

module.exports = router;
