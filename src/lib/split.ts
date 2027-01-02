import type { Trip } from "./trips";

export type Payment = { from: string; to: string; amount: number };

/**
 * What each traveler is owed (positive) or owes (negative), in cents.
 * Expenses with no payer are left out. The result always adds up to zero.
 */
export function balances(trip: Trip): Map<string, number> {
  const everyone = trip.travelers.map((t) => t.id);
  const result = new Map(everyone.map((id) => [id, 0]));
  const add = (id: string, cents: number) =>
    result.set(id, (result.get(id) ?? 0) + cents);

  for (const expense of trip.expenses) {
    if (!result.has(expense.paidBy)) continue;
    const chosen = expense.sharedBy.filter((id) => result.has(id));
    const people = chosen.length > 0 ? chosen : everyone;
    const share = Math.floor(expense.amount / people.length);
    // Cents that can't be split evenly go one each to the first people.
    const extra = expense.amount % people.length;
    people.forEach((id, i) => add(id, -share - (i < extra ? 1 : 0)));
    add(expense.paidBy, expense.amount);
  }
  return result;
}

/** Payments that settle every debt: at most one fewer than there are people. */
export function settle(trip: Trip): Payment[] {
  const open = [...balances(trip)].map(([id, amount]) => ({ id, amount }));
  const payments: Payment[] = [];
  for (;;) {
    open.sort((a, b) => a.amount - b.amount);
    const debtor = open[0];
    const creditor = open[open.length - 1];
    if (!debtor || debtor.amount >= 0) return payments;
    const amount = Math.min(-debtor.amount, creditor.amount);
    payments.push({ from: debtor.id, to: creditor.id, amount });
    debtor.amount += amount;
    creditor.amount -= amount;
  }
}
