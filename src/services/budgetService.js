import db from "../database/db";

function totalsFor(gifts = []) {
  let planned = 0;
  let committed = 0;
  let spent = 0;
  let refunded = 0;

  for (const gift of gifts) {
    const estimate = Number(gift.estPrice) || 0;
    const actual = Number(gift.actualPrice) || 0;

    if (gift.status === "Idea" || gift.status === "Shortlisted") planned += estimate;
    if (gift.status === "Shortlisted") committed += estimate;
    if (gift.status === "Bought" || gift.status === "Given") spent += actual;
    if (gift.status === "Returned") {
      spent += actual;
      refunded += Number(gift.refundAmount) || 0;
    }
  }

  const netSpent = Math.max(0, spent - refunded);
  return { planned, committed, spent: netSpent, grossSpent: spent, refunded };
}

export async function getOccasionBudgetSummary(occasionId) {
  const occasion = await db.occasions.get(occasionId);
  if (!occasion || occasion.archived) throw new Error("Occasion not found.");
  const gifts = await db.gifts.where("occasionId").equals(occasionId).filter((gift) => !gift.archived).toArray();
  const totals = totalsFor(gifts);
  const budget = Number(occasion.budget) || 0;
  const remaining = budget > 0 ? budget - totals.spent - totals.committed : null;
  return { occasionId, occasion: occasion.title, budget, ...totals, remaining, hasBudget: budget > 0, overBudget: remaining !== null && remaining < 0 };
}

export async function getPersonBudgetSummary(personId) {
  const person = await db.people.get(personId);
  if (!person || person.archived) throw new Error("Person not found.");
  const [occasions, gifts] = await Promise.all([
    db.occasions.where("personId").equals(personId).filter((item) => !item.archived).toArray(),
    db.gifts.where("personId").equals(personId).filter((gift) => !gift.archived).toArray(),
  ]);
  const totals = totalsFor(gifts);
  const occasionBudgets = occasions.reduce((sum, item) => sum + (Number(item.budget) || 0), 0);
  const budget = Number(person.budget) > 0 ? Number(person.budget) : occasionBudgets;
  const remaining = budget > 0 ? budget - totals.spent - totals.committed : null;
  return { personId, person: person.name, budget, ...totals, remaining, hasBudget: budget > 0, overBudget: remaining !== null && remaining < 0 };
}

export async function getOverallBudgetSummary() {
  const [people, allOccasions, allGifts] = await Promise.all([
    db.people.filter((item) => !item.archived).toArray(),
    db.occasions.filter((item) => !item.archived).toArray(),
    db.gifts.filter((item) => !item.archived).toArray(),
  ]);
  const activePersonIds = new Set(people.map((person) => person.id));
  const occasions = allOccasions.filter((item) => activePersonIds.has(item.personId));
  const gifts = allGifts.filter((item) => activePersonIds.has(item.personId));
  const totals = totalsFor(gifts);
  const budgetByPerson = new Map();
  for (const occasion of occasions) {
    budgetByPerson.set(occasion.personId, (budgetByPerson.get(occasion.personId) || 0) + (Number(occasion.budget) || 0));
  }
  const budget = people.reduce((sum, person) => {
    const personalBudget = Number(person.budget) || 0;
    return sum + (personalBudget > 0 ? personalBudget : (budgetByPerson.get(person.id) || 0));
  }, 0);
  const remaining = budget > 0 ? budget - totals.spent - totals.committed : null;
  return { budget, ...totals, remaining, hasBudget: budget > 0, overBudget: remaining !== null && remaining < 0 };
}

export async function getMonthlyBudgetSummary(year, month) {
  const occasions = await db.occasions.filter((item) => !item.archived).toArray();
  const monthOccasions = occasions.filter((item) => {
    if (!item.date) return false;
    const [occasionYear, occasionMonth] = item.date.split("-").map(Number);
    return occasionYear === year && occasionMonth === month;
  });
  const ids = new Set(monthOccasions.map((item) => item.id));
  const gifts = await db.gifts.filter((gift) => !gift.archived && ids.has(gift.occasionId)).toArray();
  const totals = totalsFor(gifts);
  return {
    year,
    month,
    budget: monthOccasions.reduce((sum, item) => sum + (Number(item.budget) || 0), 0),
    ...totals,
    remaining: null,
    occasionsCount: monthOccasions.length,
  };
}
