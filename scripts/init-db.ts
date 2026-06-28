import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath = path.resolve("prisma/dev.db");
const migrationDir = path.resolve("prisma/migrations/0001_init");
const migrationPath = path.join(migrationDir, "migration.sql");

fs.mkdirSync(migrationDir, { recursive: true });

const sql = execFileSync(
  process.execPath,
  [
    "node_modules/prisma/build/index.js",
    "migrate",
    "diff",
    "--from-empty",
    "--to-schema-datamodel",
    "prisma/schema.prisma",
    "--script"
  ],
  {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"]
  }
);

fs.writeFileSync(migrationPath, sql, "utf8");

if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
}

const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = OFF;");
db.exec(sql);
db.exec("PRAGMA foreign_keys = ON;");
db.close();

console.log(`Initialized SQLite database at ${dbPath}`);
console.log(`Wrote migration SQL to ${migrationPath}`);
