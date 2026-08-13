import { prisma } from "@/lib/prisma";
import { advanceRecurrence, occurrenceKey, type RecurrenceFrequency } from "@/lib/recurrence";

export { advanceRecurrence, occurrenceKey } from "@/lib/recurrence";

export async function materializeRecurringTransactions(userId: string, now = new Date()) {
  const schedules = await prisma.recurringTransaction.findMany({ where: { userId, active: true, nextRunAt: { lte: now } } });
  let created = 0;

  for (const schedule of schedules) {
    await prisma.$transaction(async (transaction) => {
      let nextRunAt = schedule.nextRunAt;
      while (nextRunAt <= now && (!schedule.endAt || nextRunAt <= schedule.endAt)) {
        const key = occurrenceKey(schedule.id, nextRunAt);
        const result = await transaction.transaction.createMany({
          data: [{ amount: schedule.amount, bank: schedule.bank, reason: schedule.reason, category: schedule.category, type: schedule.type, spentAt: nextRunAt, recurrence: "NONE", recurringTransactionId: schedule.id, occurrenceKey: key, userId }],
          skipDuplicates: true,
        });
        created += result.count;
        nextRunAt = advanceRecurrence(nextRunAt, schedule.frequency as RecurrenceFrequency);
      }
      const shouldRemainActive = !schedule.endAt || nextRunAt <= schedule.endAt;
      await transaction.recurringTransaction.update({ where: { id: schedule.id }, data: { nextRunAt, active: shouldRemainActive } });
    });
  }

  return created;
}
