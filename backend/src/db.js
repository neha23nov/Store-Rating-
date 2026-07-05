const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  uri: process.env.DATABASE_URL,
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = {
  // Wraps mysql2's [rows, fields] tuple to look like pg's { rows } shape
  // so the rest of the app can stay written the same way either way.
  query: async (sql, params = []) => {
    const [rows] = await pool.query(sql, params);
    return { rows };
  },
  pool,
};
