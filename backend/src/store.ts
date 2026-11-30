import { Injectable, OnModuleDestroy } from '@nestjs/common';
import DatabaseSync from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

@Injectable()
export class Database implements OnModuleDestroy {
  readonly db: DatabaseSync.Database;
  constructor() {
    const file = resolve(process.env.DATABASE_FILE ?? './data/homes.db');
    mkdirSync(dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.pragma('foreign_keys = ON');
    this.db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'USER', created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS listings(id INTEGER PRIMARY KEY, title TEXT NOT NULL, type TEXT NOT NULL, description TEXT NOT NULL, price_per_night REAL NOT NULL, city TEXT NOT NULL, address TEXT NOT NULL, guests_count INTEGER NOT NULL, rooms_count INTEGER NOT NULL, images TEXT NOT NULL, amenities TEXT NOT NULL, is_available INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS bookings(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), listing_id INTEGER NOT NULL REFERENCES listings(id), check_in TEXT NOT NULL, check_out TEXT NOT NULL, total_price REAL NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING', created_at TEXT NOT NULL, CHECK(check_out > check_in));`);
  }
  onModuleDestroy() { this.db.close(); }
}
