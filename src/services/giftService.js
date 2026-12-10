import db from "../database/db";

export const GIFT_STATUSES = ["Idea", "Shortlisted", "Bought", "Given", "Returned"];
const nowIso = () => new Date().toISOString();

function validatePrice(value, fieldName) {
  const price = Number(value ?? 0);
  if (!Number.isFinite(price) || price < 0) throw new Error(`${fieldName} must be zero or greater.`);
  return price;
}

export async function getGifts(personId, { includeArchived = false } = {}) {
  const gifts = await db.gifts.where("personId").equals(personId).toArray();
  return gifts
    .filter((gift) => includeArchived || !gift.archived)
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

export async function getAllGifts({ includeArchived = false } = {}) {
  const [gifts, people] = await Promise.all([db.gifts.toArray(), db.people.toArray()]);
  const activePersonIds = new Set(people.filter((person) => !person.archived).map((person) => person.id));
  return gifts
    .filter((gift) => includeArchived || (!gift.archived && activePersonIds.has(gift.personId)))
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

export async function getGiftsForOccasion(occasionId) {
  return db.gifts.where("occasionId").equals(occasionId).filter((gift) => !gift.archived).toArray();
}

export async function addGift(data) {
  const title = String(data.title ?? "").trim();
  if (!title) throw new Error("Give this gift idea a title.");

  const person = await db.people.get(data.personId);
  if (!person || person.archived) throw new Error("Person not found.");

  if (data.occasionId) {
    const occasion = await db.occasions.get(data.occasionId);
    if (!occasion || occasion.archived || occasion.personId !== data.personId) {
      throw new Error("Invalid occasion selected.");
    }
  }

  const estPrice = validatePrice(data.estPrice, "Estimated price");
  const initialStatus = data.status || "Idea";
  if (!GIFT_STATUSES.slice(0, 2).includes(initialStatus)) {
    throw new Error("A new gift must start as an idea or shortlisted item.");
  }

  const now = nowIso();
  return db.transaction("rw", db.gifts, db.statusEvents, async () => {
    const giftId = await db.gifts.add({
      personId: data.personId,
      occasionId: data.occasionId || null,
      title,
      estPrice,
      actualPrice: null,
      currency: data.currency || "INR",
      link: data.link || "",
      store: data.store || "",
      imageUrl: data.imageUrl || "",
      priority: Math.min(5, Math.max(1, Number(data.priority) || 3)),
      tags: Array.isArray(data.tags) ? data.tags : [],
      notes: data.notes || "",
      source: data.source || "manual",
      sourceCatalogId: data.sourceCatalogId || null,
      status: initialStatus,
      boughtDate: null,
      givenDate: null,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });

    await db.statusEvents.add({
      giftId,
      status: initialStatus,
      changedAt: now,
      note: "Gift idea created.",
    });
    return giftId;
  });
}

export async function updateGift(id, changes) {
  const gift = await db.gifts.get(id);
  if (!gift || gift.archived) throw new Error("Gift not found.");

  const updated = { ...changes };
  if (updated.title !== undefined) {
    updated.title = String(updated.title).trim();
    if (!updated.title) throw new Error("Gift title is required.");
  }
  if (updated.estPrice !== undefined) updated.estPrice = validatePrice(updated.estPrice, "Estimated price");
  if (updated.actualPrice !== undefined && updated.actualPrice !== null) {
    updated.actualPrice = validatePrice(updated.actualPrice, "Actual price");
  }
  if (updated.priority !== undefined) {
    updated.priority = Number(updated.priority);
    if (!Number.isInteger(updated.priority) || updated.priority < 1 || updated.priority > 5) {
      throw new Error("Priority must be between 1 and 5.");
    }
  }
  if (updated.personId !== undefined) {
    updated.personId = Number(updated.personId);
    const person = await db.people.get(updated.personId);
    if (!person || person.archived) throw new Error("Selected person not found.");
  }
  if (updated.occasionId !== undefined) {
    updated.occasionId = updated.occasionId === "" || updated.occasionId === null ? null : Number(updated.occasionId);
    if (updated.occasionId !== null) {
      const occasion = await db.occasions.get(updated.occasionId);
      const ownerId = updated.personId ?? gift.personId;
      if (!occasion || occasion.archived || occasion.personId !== ownerId) {
        throw new Error("Selected occasion does not belong to this person.");
      }
    }
  }
  delete updated.id;
  delete updated.status;
  delete updated.createdAt;
  return db.gifts.update(id, { ...updated, updatedAt: nowIso() });
}

export async function changeGiftStatus(id, newStatus, details = {}) {
  if (!GIFT_STATUSES.includes(newStatus)) throw new Error("Invalid gift status.");

  return db.transaction("rw", db.gifts, db.statusEvents, async () => {
    const gift = await db.gifts.get(id);
    if (!gift || gift.archived) throw new Error("Gift not found.");

    const oldStatus = gift.status;
    const allowed = {
      Idea: ["Shortlisted"],
      Shortlisted: ["Bought", "Idea"],
      Bought: ["Given", "Returned"],
      Given: [],
      Returned: [],
    };
    if (!allowed[oldStatus]?.includes(newStatus)) {
      throw new Error(`Cannot move a gift from ${oldStatus} to ${newStatus}.`);
    }

    const now = nowIso();
    const updates = { status: newStatus, updatedAt: now };

    if (newStatus === "Bought") {
      if (details.actualPrice === undefined || details.actualPrice === "") {
        throw new Error("Enter the actual price paid.");
      }
      updates.actualPrice = validatePrice(details.actualPrice, "Actual price");
      updates.boughtDate = details.boughtDate || new Date().toISOString().slice(0, 10);
      updates.orderNumber = details.orderNumber || "";
    }
    if (newStatus === "Given") {
      updates.givenDate = details.givenDate || new Date().toISOString().slice(0, 10);
      updates.reaction = details.reaction || "";
    }
    if (newStatus === "Returned") {
      updates.returnedDate = details.returnedDate || new Date().toISOString().slice(0, 10);
      updates.returnReason = details.returnReason || "";
      updates.refundAmount = validatePrice(details.refundAmount ?? gift.actualPrice ?? 0, "Refund amount");
      if (updates.refundAmount > Number(gift.actualPrice || 0)) {
        throw new Error("Refund cannot exceed the amount paid.");
      }
    }

    await db.gifts.update(id, updates);
    await db.statusEvents.add({
      giftId: id,
      status: newStatus,
      previousStatus: oldStatus,
      changedAt: now,
      note: details.note || "",
    });
    return true;
  });
}

export async function getGiftHistory(giftId) {
  return db.statusEvents.where("giftId").equals(giftId).sortBy("changedAt");
}

export async function getGivenGiftHistory(personId) {
  const gifts = await db.gifts.where("personId").equals(personId).toArray();
  return gifts
    .filter((gift) => !gift.archived && ["Given", "Returned"].includes(gift.status))
    .sort((a, b) => (b.givenDate || b.returnedDate || "").localeCompare(a.givenDate || a.returnedDate || ""));
}

export async function archiveGift(id) {
  return db.gifts.update(id, { archived: true, updatedAt: nowIso() });
}

export async function restoreGift(id) {
  return db.gifts.update(id, { archived: false, updatedAt: nowIso() });
}

export async function deleteGift(id) {
  return db.transaction("rw", db.gifts, db.statusEvents, async () => {
    await db.statusEvents.where("giftId").equals(id).delete();
    await db.gifts.delete(id);
  });
}
