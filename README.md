# Store Rating Platform

A full-stack web app where users rate stores (1-5). Single login system with
three roles: **System Administrator**, **Normal User**, and **Store Owner**.

Stack: **Node.js + Express** (backend API), **MySQL** (database),
**React (Vite)** (frontend).

## Project Structure

```
store-rating-app/
├── backend/          Express API + PostgreSQL access
│   ├── schema.sql     Database schema (run once to create tables)
│   ├── src/
│   │   ├── index.js       App entry point
│   │   ├── migrate.js     Applies schema.sql + creates bootstrap admin
│   │   ├── db.js          PostgreSQL connection pool
│   │   ├── middleware/auth.js   JWT auth + role-based authorization
│   │   ├── routes/auth.js       signup, login, update password
│   │   ├── routes/admin.js      dashboard, manage users/stores (admin only)
│   │   ├── routes/stores.js     browse stores, store-owner dashboard
│   │   ├── routes/ratings.js    submit/update a rating
│   │   └── utils/validators.js  shared field validation rules
│   └── .env.example
└── frontend/         React SPA
    └── src/
        ├── pages/        one component per screen
        ├── components/   Navbar, PrivateRoute, StarRating
        ├── context/      AuthContext (JWT + current user)
        └── api.js        axios instance (auto-attaches JWT)
```

##  Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set DATABASE_URL (e.g. mysql://root:@localhost:3306/store_ratings
# for a default XAMPP setup with no root password), JWT_SECRET, and the
# ADMIN_* bootstrap values
npm run migrate   # creates tables + the first admin account
npm run dev       # starts the API on http://localhost:5000
```

Log in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set in `.env` to access
the System Administrator account, then use it to create additional admins,
normal users, store owners, and stores.

## Frontend Setup

```bash
cd frontend
npm install
npm run dev   # starts the SPA on http://localhost:5173 (proxies /api to :5000)
```

Open http://localhost:5173.

## Roles & Functionality

**System Administrator**
- Dashboard: total users, total stores, total ratings
- Add users (Name, Email, Password, Address, Role) — including other admins
- Add stores (Name, Email, Address, optional Store Owner)
- View/filter/sort users and stores by Name, Email, Address, Role
- View full user detail (Store Owners also show their store's rating)

**Normal User**
- Sign up (Name, Email, Address, Password) and log in
- Update password
- Browse/search all stores by Name or Address
- See each store's overall rating and their own submitted rating
- Submit a rating (1-5) or change a previously submitted one

**Store Owner**
- Log in, update password
- Dashboard: average rating of their store + list of users who rated it

## Validation Rules (enforced both client- and server-side)

| Field    | Rule                                                            |
|----------|------------------------------------------------------------------|
| Name     | 20-60 characters                                                 |
| Address  | Up to 400 characters                                             |
| Password | 8-16 characters, at least one uppercase letter, one special char |
| Email    | Standard email format                                            |

## Design Notes

- A single `users` table with a `role` enum (`ADMIN` / `NORMAL` /
  `STORE_OWNER`) is used instead of three separate tables, since all
  roles share identical identity fields and only differ in permissions
  and their relationship to `stores`.
- Uses `mysql2/promise` for all database access; the app pool never
  enables `multipleStatements` (only the one-off migration script does,
  to run `schema.sql`), which keeps normal request handling safe from
  stacked-query injection.
- `stores.owner_id` links a store to the user account (role
  `STORE_OWNER`) that manages it.
- `ratings` has a unique `(user_id, store_id)` constraint — submitting a
  rating for a store a user already rated performs an upsert (update),
  matching the "modify their submitted rating" requirement.
- Passwords are hashed with bcrypt; authentication uses JWTs sent as
  `Authorization: Bearer <token>`; role-based route guards live in
  `middleware/auth.js` and are applied per-route/per-router.
- All list endpoints support `sortBy`/`sortDir` query params, and
  admin endpoints additionally support `name`/`email`/`address`/`role`
  filters, satisfying the sortable-listing requirement.
