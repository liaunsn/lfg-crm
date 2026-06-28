import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type Row = {
  ID: string;
  HWID?: string;
  Status?: string;
  Expiry?: string;
  "Register Date"?: string;
  "Register Name"?: string;
};

async function main() {
  const csvPath = process.argv[2];
  const productCode = (process.argv[3] ?? "NIGHTFURY").toUpperCase().replaceAll("-", "_");

  if (!csvPath) {
    throw new Error("Usage: npm run migrate:sheet -- ./sheet.csv NIGHTFURY");
  }

  const absolutePath = path.resolve(csvPath);
  const content = fs.readFileSync(absolutePath, "utf8");
  const rows = parseCsv(content) as Row[];

  await prisma.product.upsert({
    where: { code: productCode },
    update: {},
    create: {
      code: productCode,
      name: productCode
    }
  });

  let imported = 0;

  for (const row of rows) {
    const accountIds = splitAccountIds(row.ID);
    if (accountIds.length === 0) {
      continue;
    }

    const client = await prisma.client.create({
      data: {
        name: row["Register Name"] || `Imported ${productCode}`,
        telegramId: null
      }
    });

    for (const accountId of accountIds) {
      const expiryDate = parseDate(row.Expiry) ?? new Date();
      const status = normalizeStatus(row.Status, expiryDate);

      const license = await prisma.license.upsert({
        where: {
          accountId_productCode: {
            accountId,
            productCode
          }
        },
        update: {
          hwid: row.HWID || null,
          status,
          expiryDate,
          clientId: client.id
        },
        create: {
          accountId,
          hwid: row.HWID || null,
          productCode,
          status,
          expiryDate,
          clientId: client.id
        }
      });

      await prisma.licenseHistory.create({
        data: {
          licenseId: license.id,
          action: "IMPORT_GOOGLE_SHEET",
          note: JSON.stringify(row)
        }
      });

      imported += 1;
    }
  }

  console.log(`Imported ${imported} licenses for ${productCode}`);
}

function splitAccountIds(value?: string) {
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeStatus(status: string | undefined, expiryDate: Date) {
  const normalized = String(status ?? "").trim().toUpperCase();

  if (normalized === "BLOCK" || normalized === "BLOCKED") {
    return "BLOCKED";
  }

  if (normalized === "TRIAL") {
    return expiryDate <= new Date() ? "EXPIRED" : "TRIAL";
  }

  if (normalized === "EXPIRED" || expiryDate <= new Date()) {
    return "EXPIRED";
  }

  return "ACTIVE";
}

function parseDate(value?: string) {
  if (!value) {
    return null;
  }

  const normalized = value.trim();
  const parsed = new Date(normalized);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }

  const match = normalized.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!match) {
    return null;
  }

  const [, day, month, year] = match;
  return new Date(Number(year), Number(month) - 1, Number(day));
}

function parseCsv(content: string) {
  const lines = content.replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  const headers = parseCsvLine(lines[0]);

  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
  });
}

function parseCsvLine(line: string) {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const nextChar = line[index + 1];

    if (char === '"' && nextChar === '"') {
      current += '"';
      index += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      values.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current);
  return values.map((value) => value.trim());
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
