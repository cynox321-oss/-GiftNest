import Dexie from "dexie";

/**
 * GiftNest stores guest data on the current device.
 * The IndexedDB database is intentionally local-first; no account or server is required.
 */
export const db = new Dexie("GiftNestDB");

db.version(1).stores({
  people: "++id, name, relationship, birthday, archived, createdAt, updatedAt",
  occasions: "++id, personId, title, date, recurrence, archived, createdAt, updatedAt",
  gifts: "++id, personId, occasionId, title, status, estPrice, actualPrice, source, sourceCatalogId, createdAt, updatedAt, boughtDate, givenDate",
  statusEvents: "++id, giftId, status, changedAt",
  reminderLogs: "++id, occasionId, reminderKey, scheduledDate, sentAt, [occasionId+reminderKey+scheduledDate]",
  settings: "&key, updatedAt",
});

db.on("populate", async () => {
  const now = new Date().toISOString();
  await db.settings.bulkPut([
    { key: "currency", value: "INR", updatedAt: now },
    { key: "theme", value: "light", updatedAt: now },
    { key: "defaultLeadTimeDays", value: 14, updatedAt: now },
    { key: "notificationsEnabled", value: false, updatedAt: now },
  ]);
});

export default db;
