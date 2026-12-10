import db from "../database/db";

const nowIso = () => new Date().toISOString();

export function isValidDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return false;
  const [year, month, day] = date.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;
}

export async function getOccasions(personId) {
  return db.occasions
    .where("personId")
    .equals(personId)
    .filter((occasion) => !occasion.archived)
    .toArray();
}

export async function getAllOccasions({ includeArchived = false } = {}) {
  const [items, people] = await Promise.all([db.occasions.toArray(), db.people.toArray()]);
  const activePersonIds = new Set(people.filter((person) => !person.archived).map((person) => person.id));
  return items
    .filter((item) => includeArchived || (!item.archived && activePersonIds.has(item.personId)))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function addOccasion(data) {
  const title = String(data.title ?? "").trim();
  if (!title) throw new Error("Occasion title is required.");
  if (!isValidDate(data.date)) throw new Error("Please enter a valid occasion date.");

  const person = await db.people.get(data.personId);
  if (!person || person.archived) throw new Error("Person not found.");

  const budget = Number(data.budget ?? 0);
  if (!Number.isFinite(budget) || budget < 0) throw new Error("Budget must be zero or greater.");

  const leadTimeDays = Number(data.leadTimeDays ?? 14);
  if (!Number.isInteger(leadTimeDays) || leadTimeDays < 1 || leadTimeDays > 365) {
    throw new Error("Reminder lead time must be between 1 and 365 days.");
  }

  const now = nowIso();
  return db.occasions.add({
    personId: data.personId,
    title,
    date: data.date,
    recurrence: ["none", "yearly", "monthly"].includes(data.recurrence)
      ? data.recurrence
      : "none",
    budget,
    leadTimeDays,
    reminderEnabled: data.reminderEnabled !== false,
    notes: data.notes || "",
    archived: false,
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateOccasion(id, changes) {
  const occasion = await db.occasions.get(id);
  if (!occasion || occasion.archived) throw new Error("Occasion not found.");

  const updated = { ...changes };
  if (updated.title !== undefined) {
    updated.title = String(updated.title).trim();
    if (!updated.title) throw new Error("Occasion title is required.");
  }
  if (updated.date !== undefined && !isValidDate(updated.date)) {
    throw new Error("Please enter a valid occasion date.");
  }
  if (updated.budget !== undefined) {
    updated.budget = Number(updated.budget);
    if (!Number.isFinite(updated.budget) || updated.budget < 0) {
      throw new Error("Budget must be zero or greater.");
    }
  }
  if (updated.leadTimeDays !== undefined) {
    updated.leadTimeDays = Number(updated.leadTimeDays);
    if (!Number.isInteger(updated.leadTimeDays) || updated.leadTimeDays < 1 || updated.leadTimeDays > 365) {
      throw new Error("Reminder lead time must be between 1 and 365 days.");
    }
  }
  delete updated.id;
  delete updated.personId;
  delete updated.createdAt;

  return db.occasions.update(id, { ...updated, updatedAt: nowIso() });
}

export async function archiveOccasion(id) {
  return db.occasions.update(id, { archived: true, updatedAt: nowIso() });
}

export async function restoreOccasion(id) {
  return db.occasions.update(id, { archived: false, updatedAt: nowIso() });
}

export function getNextOccurrence(occasion, fromDate = new Date()) {
  const [year, month, day] = occasion.date.split("-").map(Number);
  const today = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  let candidate = new Date(year, month - 1, day);

  if (occasion.recurrence === "yearly") {
    const targetYear = today.getFullYear();
    const safeDay = month === 2 && day === 29 && !((targetYear % 4 === 0 && targetYear % 100 !== 0) || targetYear % 400 === 0) ? 28 : day;
    candidate = new Date(targetYear, month - 1, safeDay);
    if (candidate < today) {
      const nextYear = targetYear + 1;
      const nextSafeDay = month === 2 && day === 29 && !((nextYear % 4 === 0 && nextYear % 100 !== 0) || nextYear % 400 === 0) ? 28 : day;
      candidate = new Date(nextYear, month - 1, nextSafeDay);
    }
  } else if (occasion.recurrence === "monthly") {
    candidate = new Date(today.getFullYear(), today.getMonth(), Math.min(day, new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()));
    if (candidate < today) {
      const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      candidate = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), Math.min(day, new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()));
    }
  }

  return candidate;
}
