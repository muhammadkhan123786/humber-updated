/**
 * Copy latest CustomerTicketStatus onto ticket.ticketStatusId
 * so dashboard Open Tickets counts work for older tickets.
 *
 * npx ts-node --transpile-only scripts/backfill-ticket-status-id.ts
 */
import "dotenv/config";
import mongoose from "mongoose";
import { customerTicketBase } from "../src/models/ticket-management-system-models/customer.ticket.base.models";
import { CustomerTicketStatus } from "../src/models/ticket-management-system-models/customer.ticket.status.manager.models";

async function main() {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/humber");

  const missing = await customerTicketBase
    .find({
      isDeleted: { $ne: true },
      $or: [{ ticketStatusId: null }, { ticketStatusId: { $exists: false } }],
    })
    .select("_id ticketCode")
    .lean();

  console.log("Tickets missing ticketStatusId:", missing.length);

  let updated = 0;
  for (const t of missing) {
    const latest = await CustomerTicketStatus.findOne({
      customerTicketId: t._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!latest?.customerTicketStatusId) continue;

    await customerTicketBase.updateOne(
      { _id: t._id },
      { $set: { ticketStatusId: latest.customerTicketStatusId } },
    );
    updated += 1;
  }

  console.log("Backfilled:", updated);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
