import db from "../database/db";

const nowIso = () => new Date().toISOString();

function validateName(value) {
  const name = String(value ?? "").trim();
  if (!name) throw new Error("Name is required.");
  if (name.length > 80) throw new Error("Name must be 80 characters or fewer.");
  return name;
}

function validateBudget(value) {
  const amount = Number(value ?? 0);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Budget must be zero or greater.");
  }
  return amount;
}

export async function getPeople({ includeArchived = false } = {}) {
  const records = await db.people.toArray();
  return records
    .filter((person) => includeArchived || !person.archived)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function addPerson(personData) {
  const name = validateName(personData.name);
  const budget = validateBudget(personData.budget);
  const now = nowIso();
  const birthday = personData.birthday || "";

  return db.transaction("rw", db.people, db.occasions, async () => {
    const personId = await db.people.add({
      name,
      relationship: personData.relationship || "Family",
      birthday,
      interests: Array.isArray(personData.interests) ? personData.interests : [],
      likes: personData.likes || "",
      dislikes: personData.dislikes || "",
      sizes: personData.sizes || "",
      notes: personData.notes || "",
      budget,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });

    if (birthday) {
      await db.occasions.add({
        personId,
        title: "Birthday",
        date: birthday,
        recurrence: "yearly",
        budget: 0,
        leadTimeDays: 14,
        reminderEnabled: true,
        archived: false,
        createdAt: now,
        updatedAt: now,
      });
    }

    return personId;
  });
}

export async function updatePerson(id, changes) {
  const person = await db.people.get(id);
  if (!person || person.archived) throw new Error("Person not found.");

  const updated = { ...changes };
  if (updated.name !== undefined) updated.name = validateName(updated.name);
  if (updated.budget !== undefined) updated.budget = validateBudget(updated.budget);
  if (updated.interests !== undefined && !Array.isArray(updated.interests)) {
    updated.interests = String(updated.interests)
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  const nextBirthday = updated.birthday;
  delete updated.id;
  delete updated.archived;
  delete updated.createdAt;

  return db.transaction("rw", db.people, db.occasions, async () => {
    await db.people.update(id, { ...updated, updatedAt: nowIso() });

    if (nextBirthday !== undefined && nextBirthday !== person.birthday) {
      const birthdayOccasions = await db.occasions
        .where("personId")
        .equals(id)
        .filter((item) => item.title.toLowerCase() === "birthday" && !item.archived)
        .toArray();

      if (nextBirthday) {
        if (birthdayOccasions.length) {
          await db.occasions.update(birthdayOccasions[0].id, {
            date: nextBirthday,
            recurrence: "yearly",
            updatedAt: nowIso(),
          });
        } else {
          await db.occasions.add({
            personId: id,
            title: "Birthday",
            date: nextBirthday,
            recurrence: "yearly",
            budget: 0,
            leadTimeDays: 14,
            reminderEnabled: true,
            archived: false,
            createdAt: nowIso(),
            updatedAt: nowIso(),
          });
        }
      } else if (birthdayOccasions.length) {
        await db.occasions.update(birthdayOccasions[0].id, {
          archived: true,
          updatedAt: nowIso(),
        });
      }
    }
  });
}

export async function archivePerson(id) {
  return db.people.update(id, { archived: true, updatedAt: nowIso() });
}

export async function restorePerson(id) {
  return db.people.update(id, { archived: false, updatedAt: nowIso() });
}

export async function deletePerson(id) {
  return db.transaction("rw", db.people, db.occasions, db.gifts, db.statusEvents, async () => {
    const gifts = await db.gifts.where("personId").equals(id).toArray();
    const giftIds = gifts.map((gift) => gift.id);
    if (giftIds.length) {
      await db.statusEvents.where("giftId").anyOf(giftIds).delete();
    }
    await db.gifts.where("personId").equals(id).delete();
    await db.occasions.where("personId").equals(id).delete();
    await db.people.delete(id);
  });
}
