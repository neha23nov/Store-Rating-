/**
 * Runs schema.sql against DATABASE_URL, then ensures an initial
 * System Administrator account exists (created from .env values) so
 * there's always a way to log in and start managing the platform.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function run() {
  const schemaPath = path.join(__dirname, '..', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  // multipleStatements is only enabled here, for running the schema file;
  // the app's normal pool (db.js) does NOT enable it, to avoid SQL injection
  // via stacked queries in regular request handling.
  const connection = await mysql.createConnection({
    uri: process.env.DATABASE_URL,
    multipleStatements: true,
  });

  try {
    console.log('Applying schema...');
    await connection.query(schemaSql);
    console.log('Schema applied successfully.');

    const email = process.env.ADMIN_EMAIL;
    const [existingRows] = await connection.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingRows.length === 0) {
      const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
      await connection.query(
        `INSERT INTO users (name, email, password_hash, address, role)
         VALUES (?, ?, ?, ?, 'ADMIN')`,
        [process.env.ADMIN_NAME, email, hash, process.env.ADMIN_ADDRESS]
      );
      console.log(`Bootstrap admin created: ${email}`);
    } else {
      console.log('Bootstrap admin already exists, skipping.');
    }
  } finally {
    await connection.end();
  }
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
