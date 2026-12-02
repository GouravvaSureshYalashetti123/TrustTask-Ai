import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';
import { config } from '../config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, 'schema.sql');

let sqlDb = null;
let SQL = null;
let inTransaction = false;

function persist() {
  if (!sqlDb || inTransaction) return;
  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const data = sqlDb.export();
  const tempPath = `${config.dbPath}.tmp`;
  fs.writeFileSync(tempPath, Buffer.from(data));
  fs.renameSync(tempPath, config.dbPath);
}

export async function initDb() {
  if (sqlDb) return db;

  SQL = await initSqlJs();
  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(config.dbPath)) {
    const buffer = fs.readFileSync(config.dbPath);
    sqlDb = new SQL.Database(buffer);
  } else {
    sqlDb = new SQL.Database();
  }

  const schema = fs.readFileSync(schemaPath, 'utf8');
  sqlDb.exec(schema);
  persist();
  return db;
}

function normalizeParams(params) {
  if (!params || params.length === 0) return [];
  if (params.length === 1 && Array.isArray(params[0])) return params[0];
  return params;
}

export const db = {
  all(sql, ...params) {
    const stmt = sqlDb.prepare(sql);
    stmt.bind(normalizeParams(params));
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  },

  get(sql, ...params) {
    const stmt = sqlDb.prepare(sql);
    stmt.bind(normalizeParams(params));
    const row = stmt.step() ? stmt.getAsObject() : null;
    stmt.free();
    return row;
  },

  run(sql, ...params) {
    const bound = normalizeParams(params);
    sqlDb.run(sql, bound);
    const idRow = db.get('SELECT last_insert_rowid() AS id, changes() AS changes');
    persist();
    return {
      lastInsertRowid: idRow?.id ?? 0,
      changes: idRow?.changes ?? 0,
    };
  },

  exec(sql) {
    sqlDb.exec(sql);
    persist();
  },

  transaction(fn) {
    if (inTransaction) {
      return fn();
    }
    inTransaction = true;
    sqlDb.exec('BEGIN TRANSACTION;');
    try {
      const result = fn();
      sqlDb.exec('COMMIT;');
      inTransaction = false;
      persist();
      return result;
    } catch (err) {
      try {
        sqlDb.exec('ROLLBACK;');
      } catch {
        // Ignore rollback failure if no active transaction
      } finally {
        inTransaction = false;
      }
      throw err;
    }
  },
};
