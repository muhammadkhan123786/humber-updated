/**
 * Seeds TechnicianMgmtJob rows + techniciansjobs active rows for real dashboard metrics.
 * Requires technicians already seeded (seed-technician-dashboard.js).
 */
const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/humber";
const SEED_TAG = "technician-dashboard-demo";

const STATUSES = [
  "Assigned",
  "En Route",
  "In Progress",
  "Paused",
  "Completed",
  "Overdue",
];

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function atHour(day, hour, minute = 0) {
  const x = new Date(day);
  x.setHours(hour, minute, 0, 0);
  return x;
}

async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  console.log("Connected", MONGO_URI);

  const techs = await db
    .collection("technicians")
    .find({ isDeleted: { $ne: true } })
    .toArray();

  if (!techs.length) {
    console.error("No technicians found. Run seed-technician-dashboard.js first.");
    process.exit(1);
  }

  await db.collection("technicianmgmtjobs").deleteMany({ seedTag: SEED_TAG });
  await db.collection("techniciansjobs").deleteMany({ seedTag: SEED_TAG });

  // Ensure job statuses exist for techniciansjobs refs
  const statusIds = {};
  for (const name of STATUSES) {
    let doc = await db.collection("technicianjobstatuses").findOne({
      technicianJobStatus: name,
    });
    if (!doc) {
      const ins = await db.collection("technicianjobstatuses").insertOne({
        technicianJobStatus: name,
        canChooseTechnician: name === "Assigned",
        isActive: true,
        isDeleted: false,
        seedTag: SEED_TAG,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      doc = { _id: ins.insertedId, technicianJobStatus: name };
    }
    statusIds[name] = doc._id;
  }

  const today = startOfDay(new Date());
  const specsFallback = ["Electrical", "Battery", "Mobility Scooter", "Mechanical"];
  const zonesFallback = [
    "North Zone",
    "Central Zone",
    "South Zone",
    "East Zone",
    "West Zone",
  ];

  const mgmtJobs = [];
  const activeJobs = [];
  let jobSeq = 1;

  const pushJob = (tech, opts) => {
    const {
      dayOffset,
      startHour,
      durationMin,
      status,
      specialization,
      zone,
      onTime = true,
    } = opts;
    const day = addDays(today, dayOffset);
    const start = atHour(day, startHour, opts.startMinute || 0);
    const end = new Date(start.getTime() + durationMin * 60000);
    const jobCode = `JOB-${String(jobSeq++).padStart(4, "0")}`;
    const techZone = tech.additionalInformation?.zone || zone;

    mgmtJobs.push({
      technicianId: tech._id,
      jobCode,
      status,
      specialization,
      zone: techZone,
      scheduledStart: start,
      scheduledEnd: end,
      durationMinutes: durationMin,
      onTime,
      isActive: !["Completed"].includes(status),
      isDeleted: false,
      seedTag: SEED_TAG,
      createdAt: start,
      updatedAt: new Date(),
    });

    if (["Assigned", "En Route", "In Progress", "Paused", "Overdue"].includes(status)) {
      activeJobs.push({
        jobId: jobCode,
        ticketId: new mongoose.Types.ObjectId(),
        technicianId: tech._id,
        isJobCompleted: false,
        services: [],
        parts: [],
        inspections: [],
        jobStatusId: statusIds[status],
        isActive: true,
        isDeleted: false,
        seedTag: SEED_TAG,
        createdAt: start,
        updatedAt: new Date(),
      });
    }
  };

  techs.forEach((tech, idx) => {
    const zone =
      tech.additionalInformation?.zone || zonesFallback[idx % zonesFallback.length];
    const specs = specsFallback;

    // Past week completed / overdue history
    for (let d = -6; d <= -1; d++) {
      const count = 1 + ((idx + Math.abs(d)) % 3);
      for (let c = 0; c < count; c++) {
        const overdue = (idx + d + c) % 7 === 0;
        pushJob(tech, {
          dayOffset: d,
          startHour: 9 + c * 2,
          durationMin: 35 + ((idx + c) % 4) * 8,
          status: overdue ? "Overdue" : "Completed",
          specialization: specs[(idx + c) % specs.length],
          zone,
          onTime: !overdue && (idx + c) % 5 !== 0,
        });
      }
    }

    // Today schedule
    if (idx % 8 === 0) {
      // overloaded
      pushJob(tech, { dayOffset: 0, startHour: 9, durationMin: 50, status: "In Progress", specialization: "Battery", zone });
      pushJob(tech, { dayOffset: 0, startHour: 11, durationMin: 45, status: "Assigned", specialization: "Electrical", zone });
      pushJob(tech, { dayOffset: 0, startHour: 13, durationMin: 40, status: "Assigned", specialization: "Battery", zone });
      pushJob(tech, { dayOffset: 0, startHour: 15, durationMin: 55, status: "Overdue", specialization: "Mechanical", zone, onTime: false });
      pushJob(tech, { dayOffset: 0, startHour: 16, durationMin: 35, status: "Assigned", specialization: "Mobility Scooter", zone });
    } else if (idx % 8 === 1) {
      pushJob(tech, { dayOffset: 0, startHour: 10, durationMin: 48, status: "Assigned", specialization: "Mobility Scooter", zone });
      pushJob(tech, { dayOffset: 0, startHour: 14, durationMin: 42, status: "Assigned", specialization: "Mechanical", zone });
    } else if (idx % 8 === 2) {
      pushJob(tech, { dayOffset: 0, startHour: 9, durationMin: 40, status: "En Route", specialization: "Electrical", zone });
      pushJob(tech, { dayOffset: 0, startHour: 12, durationMin: 50, status: "Assigned", specialization: "Battery", zone });
      pushJob(tech, { dayOffset: 0, startHour: 15, durationMin: 45, status: "Assigned", specialization: "Electrical", zone });
    } else if (idx % 8 === 3) {
      pushJob(tech, { dayOffset: 0, startHour: 11, durationMin: 44, status: "Assigned", specialization: "Mechanical", zone });
    } else if (idx % 8 === 4) {
      pushJob(tech, { dayOffset: 0, startHour: 9, durationMin: 39, status: "In Progress", specialization: "Electrical", zone });
      pushJob(tech, { dayOffset: 0, startHour: 11, durationMin: 42, status: "En Route", specialization: "Mobility Scooter", zone });
      pushJob(tech, { dayOffset: 0, startHour: 13, durationMin: 50, status: "Assigned", specialization: "Battery", zone });
      pushJob(tech, { dayOffset: 0, startHour: 15, durationMin: 40, status: "Paused", specialization: "Electrical", zone });
    } else if (idx % 8 === 5) {
      pushJob(tech, { dayOffset: 0, startHour: 14, durationMin: 55, status: "Paused", specialization: "Battery", zone });
    } else if (idx % 8 === 6) {
      pushJob(tech, { dayOffset: 0, startHour: 10, durationMin: 46, status: "In Progress", specialization: "Mobility Scooter", zone });
      pushJob(tech, { dayOffset: 0, startHour: 13, durationMin: 48, status: "Assigned", specialization: "Mechanical", zone });
      pushJob(tech, { dayOffset: 0, startHour: 16, durationMin: 36, status: "Assigned", specialization: "Electrical", zone });
    }
    // idx % 8 === 7 => Off duty today (no open jobs)

    // Next 7 days forecast volume
    for (let d = 1; d <= 7; d++) {
      const peak = d === 4 || d === 5 || d === 6; // Thu Fri Sat-ish depending on today
      const count = peak ? 2 + (idx % 2) : 1;
      for (let c = 0; c < count; c++) {
        pushJob(tech, {
          dayOffset: d,
          startHour: 9 + c * 3,
          durationMin: 40 + ((idx + d) % 3) * 5,
          status: "Assigned",
          specialization: specs[(idx + d + c) % specs.length],
          zone,
        });
      }
    }
  });

  if (mgmtJobs.length) {
    await db.collection("technicianmgmtjobs").insertMany(mgmtJobs);
  }
  if (activeJobs.length) {
    await db.collection("techniciansjobs").insertMany(activeJobs);
  }

  console.log("Inserted mgmt jobs:", mgmtJobs.length);
  console.log("Inserted active techniciansjobs:", activeJobs.length);
  console.log("By status:", STATUSES.map((s) => `${s}=${mgmtJobs.filter((j) => j.status === s).length}`).join(", "));
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
