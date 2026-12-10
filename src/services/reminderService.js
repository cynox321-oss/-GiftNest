import db from "../database/db";
import { getNextOccurrence } from "./occasionService";

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function safeDate(year, month, day) {
  if (month === 2 && day === 29) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return new Date(year, month - 1, leap ? 29 : 28);
  }
  return new Date(year, month - 1, day);
}

function getPreviousOccurrence(occasion, today) {
  const [year, month, day] = occasion.date.split("-").map(Number);
  if (occasion.recurrence === "yearly") {
    let candidate = safeDate(today.getFullYear(), month, day);
    if (candidate >= today) candidate = safeDate(today.getFullYear() - 1, month, day);
    return candidate;
  }
  if (occasion.recurrence === "monthly") {
    let candidate = safeDate(today.getFullYear(), today.getMonth() + 1, day);
    if (candidate >= today) candidate = safeDate(today.getFullYear(), today.getMonth(), day);
    return candidate;
  }
  return new Date(year, month - 1, day);
}

export async function getDueReminders(referenceDate = new Date()) {
  const [occasions, people, gifts] = await Promise.all([
    db.occasions.filter((item) => !item.archived && item.reminderEnabled !== false).toArray(),
    db.people.filter((item) => !item.archived).toArray(),
    db.gifts.filter((item) => !item.archived).toArray(),
  ]);
  const personMap = new Map(people.map((person) => [person.id, person]));
  const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const due = [];

  for (const occasion of occasions) {
    const person = personMap.get(occasion.personId);
    if (!person) continue;

    const occasionGifts = gifts.filter((gift) => gift.occasionId === occasion.id);
    const boughtCount = occasionGifts.filter((gift) => ["Bought", "Given"].includes(gift.status)).length;
    const nextDate = getNextOccurrence(occasion, today);
    const diffDays = Math.round((nextDate - today) / 86400000);
    const lastDate = getPreviousOccurrence(occasion, today);
    const daysSinceLast = Math.round((today - lastDate) / 86400000);
    const lastDateKey = dateKey(lastDate);
    const alreadyGivenThisCycle = occasionGifts.some((gift) => gift.status === "Given" && gift.givenDate && gift.givenDate >= lastDateKey);
    if (daysSinceLast >= 1 && daysSinceLast <= 30 && diffDays > 14 && !alreadyGivenThisCycle) {
      const reminderKey = "missed-review";
      const log = await db.reminderLogs
        .where("[occasionId+reminderKey+scheduledDate]")
        .equals([occasion.id, reminderKey, lastDateKey])
        .first();
      if (!log) {
        due.push({
          id: `${occasion.id}-${reminderKey}-${lastDateKey}`,
          occasionId: occasion.id,
          personId: person.id,
          personName: person.name,
          occasionTitle: occasion.title,
          date: lastDate,
          daysLeft: -daysSinceLast,
          reminderKey,
          scheduledDate: lastDateKey,
          title: `Did ${person.name} get their ${occasion.title} gift?`,
          body: "This occasion has passed. Review the gift list and update its status.",
        });
      }
      continue;
    }

    const lead = Math.max(1, Number(occasion.leadTimeDays) || 14);
    let checkpoint = null;

    // Choose the most relevant checkpoint if the user has not opened the app on the exact day.
    if (diffDays === 0) {
      checkpoint = { key: "day-of", title: `Today is ${person.name}'s ${occasion.title}`, body: "Make the moment count." };
    } else if (diffDays === 1) {
      checkpoint = { key: "1-day", title: `Tomorrow: ${person.name}'s ${occasion.title}`, body: `A final check before the special day. ${boughtCount} gifts bought or given.` };
    } else if (diffDays > 1 && diffDays <= 7) {
      checkpoint = { key: "7-days", title: `One week to ${occasion.title}`, body: `${boughtCount} gifts bought or given so far. Take a look at the shortlist.` };
    } else if (diffDays > 7 && diffDays <= lead) {
      checkpoint = { key: `lead-${lead}`, title: `${diffDays} days to ${person.name}'s ${occasion.title}`, body: `A good time to start planning. You have ${occasionGifts.length} gift ${occasionGifts.length === 1 ? "idea" : "ideas"}.` };
    } else if (diffDays === -1) {
      checkpoint = { key: "day-after", title: `How did ${occasion.title} go?`, body: "Update the gift status when you have a moment." };
    }

    if (!checkpoint) continue;

    // Tie the log to the occasion date, not today's date, so opening the app repeatedly won't duplicate it.
    const scheduledDate = dateKey(nextDate);
    const log = await db.reminderLogs
      .where("[occasionId+reminderKey+scheduledDate]")
      .equals([occasion.id, checkpoint.key, scheduledDate])
      .first();
    if (log) continue;

    due.push({
      id: `${occasion.id}-${checkpoint.key}-${scheduledDate}`,
      occasionId: occasion.id,
      personId: person.id,
      personName: person.name,
      occasionTitle: occasion.title,
      date: nextDate,
      daysLeft: diffDays,
      reminderKey: checkpoint.key,
      scheduledDate,
      title: checkpoint.title,
      body: checkpoint.body,
    });
  }

  return due.sort((a, b) => a.daysLeft - b.daysLeft);
}

export async function markReminderHandled(reminder) {
  return db.reminderLogs.add({
    occasionId: reminder.occasionId,
    reminderKey: reminder.reminderKey,
    scheduledDate: reminder.scheduledDate,
    sentAt: new Date().toISOString(),
  });
}

export async function getAllReminderSettings() {
  const occasions = await db.occasions.filter((item) => !item.archived).toArray();
  return occasions.map((occasion) => ({
    id: occasion.id,
    title: occasion.title,
    date: occasion.date,
    leadTimeDays: occasion.leadTimeDays || 14,
    reminderEnabled: occasion.reminderEnabled !== false,
  }));
}
