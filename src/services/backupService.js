import db from "../database/db";

const TABLES = ["people", "occasions", "gifts", "statusEvents", "reminderLogs", "settings"];

export async function createBackup() {
  const data = {};
  for (const table of TABLES) data[table] = await db[table].toArray();
  return {
    app: "GiftNest",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export async function restoreBackup(payload, mode = "merge") {
  if (payload?.app !== "GiftNest" || payload?.schemaVersion !== 1 || !payload.data) {
    throw new Error("This file is not a supported GiftNest backup.");
  }

  for (const table of TABLES) {
    if (!Array.isArray(payload.data[table])) throw new Error(`Backup is missing ${table} data.`);
  }

  await db.transaction("rw", ...TABLES.map((name) => db[name]), async () => {
    if (mode === "replace") {
      for (const name of TABLES) await db[name].clear();
    }

    for (const name of TABLES) {
      const rows = payload.data[name];
      if (!rows.length) continue;
      if (mode === "replace") {
        await db[name].bulkPut(rows);
      } else {
        for (const row of rows) {
          const existing = row.id !== undefined
            ? await db[name].get(row.id)
            : row.key !== undefined
              ? await db[name].get(row.key)
              : null;
          if (!existing) await db[name].add(row);
        }
      }
    }
  });

  return Object.fromEntries(TABLES.map((name) => [name, payload.data[name].length]));
}

export function downloadJson(payload, filename = "giftnest-backup.json") {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  downloadBlob(blob, filename);
}

export async function exportCsv() {
  const [people, occasions, gifts] = await Promise.all([
    db.people.toArray(),
    db.occasions.toArray(),
    db.gifts.toArray(),
  ]);
  const peopleMap = new Map(people.map((person) => [person.id, person.name]));
  const occasionsMap = new Map(occasions.map((occasion) => [occasion.id, occasion.title]));
  const columns = ["Person", "Occasion", "Gift", "Status", "Estimated price", "Actual price", "Store", "Link", "Given date", "Notes"];
  const rows = gifts.map((gift) => [
    peopleMap.get(gift.personId) || "",
    occasionsMap.get(gift.occasionId) || "",
    gift.title,
    gift.status,
    gift.estPrice ?? "",
    gift.actualPrice ?? "",
    gift.store || "",
    gift.link || "",
    gift.givenDate || "",
    gift.notes || "",
  ]);
  const csv = [columns, ...rows]
    .map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
  downloadBlob(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }), "giftnest-gifts.csv");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function clearAllData() {
  await db.transaction("rw", ...TABLES.map((name) => db[name]), async () => {
    for (const name of TABLES) await db[name].clear();
  });
}
