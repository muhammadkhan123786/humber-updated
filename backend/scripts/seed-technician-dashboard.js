/**
 * Seeds demo technicians + related docs for Technician Management dashboard.
 * Safe to re-run: clears only docs tagged seedTag=technician-dashboard-demo
 */
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/humber";
const SEED_TAG = "technician-dashboard-demo";

const TECHS = [
  {
    firstName: "Hector",
    lastName: "Castro",
    email: "h.castro@humber.demo",
    phone: "+44 7700 900101",
    zone: "North Zone",
    status: "Busy",
    employeeId: "TECH-001",
    skills: ["Electrical", "Battery"],
    salary: 3200,
    rating: 4.9,
    workload: 100,
    jobsToday: 5,
    nextJob: "10:30",
    avgTime: "42 min",
    sla: "High",
    uiStatus: "On Job",
  },
  {
    firstName: "Priya",
    lastName: "Wilson",
    email: "p.wilson@humber.demo",
    phone: "+44 7700 900102",
    zone: "Central Zone",
    status: "Available",
    employeeId: "TECH-002",
    skills: ["Mobility Scooter", "Mechanical"],
    salary: 3100,
    rating: 4.8,
    workload: 55,
    jobsToday: 2,
    nextJob: "11:15",
    avgTime: "48 min",
    sla: "Low",
    uiStatus: "Available",
  },
  {
    firstName: "Ethan",
    lastName: "Davis",
    email: "e.davis@humber.demo",
    phone: "+44 7700 900103",
    zone: "South Zone",
    status: "Busy",
    employeeId: "TECH-003",
    skills: ["Battery", "Electrical"],
    salary: 3000,
    rating: 4.7,
    workload: 85,
    jobsToday: 4,
    nextJob: "12:00",
    avgTime: "51 min",
    sla: "Medium",
    uiStatus: "Traveling",
  },
  {
    firstName: "Sofia",
    lastName: "Martinez",
    email: "s.martinez@humber.demo",
    phone: "+44 7700 900104",
    zone: "East Zone",
    status: "Available",
    employeeId: "TECH-004",
    skills: ["Mechanical"],
    salary: 2900,
    rating: 4.6,
    workload: 40,
    jobsToday: 1,
    nextJob: "13:45",
    avgTime: "44 min",
    sla: "Low",
    uiStatus: "Available",
  },
  {
    firstName: "James",
    lastName: "Okonkwo",
    email: "j.okonkwo@humber.demo",
    phone: "+44 7700 900105",
    zone: "North Zone",
    status: "Busy",
    employeeId: "TECH-005",
    skills: ["Electrical", "Mobility Scooter"],
    salary: 3300,
    rating: 4.95,
    workload: 95,
    jobsToday: 5,
    nextJob: "09:45",
    avgTime: "39 min",
    sla: "High",
    uiStatus: "On Job",
  },
  {
    firstName: "Amelia",
    lastName: "Chen",
    email: "a.chen@humber.demo",
    phone: "+44 7700 900106",
    zone: "West Zone",
    status: "Available",
    employeeId: "TECH-006",
    skills: ["Battery"],
    salary: 2800,
    rating: 4.5,
    workload: 25,
    jobsToday: 1,
    nextJob: "15:00",
    avgTime: "55 min",
    sla: "Low",
    uiStatus: "Break",
  },
  {
    firstName: "Noah",
    lastName: "Patel",
    email: "n.patel@humber.demo",
    phone: "+44 7700 900107",
    zone: "Central Zone",
    status: "Busy",
    employeeId: "TECH-007",
    skills: ["Mobility Scooter", "Mechanical", "Electrical"],
    salary: 3400,
    rating: 4.85,
    workload: 70,
    jobsToday: 3,
    nextJob: "14:20",
    avgTime: "46 min",
    sla: "Medium",
    uiStatus: "On Job",
  },
  {
    firstName: "Olivia",
    lastName: "Brooks",
    email: "o.brooks@humber.demo",
    phone: "+44 7700 900108",
    zone: "South Zone",
    status: "Available",
    employeeId: "TECH-008",
    skills: ["Mechanical", "Battery"],
    salary: 2750,
    rating: 4.4,
    workload: 15,
    jobsToday: 0,
    nextJob: "—",
    avgTime: "50 min",
    sla: "Low",
    uiStatus: "Off Duty",
  },
];

async function clearPrevious(db) {
  const users = await db
    .collection("users")
    .find({ "additionalInformation.seedTag": SEED_TAG })
    .toArray()
    .catch(() => []);

  // Also find by demo emails
  const demoEmails = TECHS.map((t) => t.email);
  const userDocs = await db
    .collection("users")
    .find({ email: { $in: demoEmails } })
    .toArray();
  const userIds = userDocs.map((u) => u._id);

  const techDocs = await db
    .collection("technicians")
    .find({
      $or: [
        { employeeId: { $in: TECHS.map((t) => t.employeeId) } },
        { accountId: { $in: userIds } },
      ],
    })
    .toArray();

  const personIds = techDocs.map((t) => t.personId).filter(Boolean);
  const contactIds = techDocs.map((t) => t.contactId).filter(Boolean);
  const addressIds = techDocs.map((t) => t.addressId).filter(Boolean);
  const techIds = techDocs.map((t) => t._id);

  if (techIds.length) {
    await db.collection("technicians").deleteMany({ _id: { $in: techIds } });
  }
  if (personIds.length) {
    await db.collection("people").deleteMany({ _id: { $in: personIds } });
  }
  if (contactIds.length) {
    await db.collection("contacts").deleteMany({ _id: { $in: contactIds } });
  }
  if (addressIds.length) {
    await db.collection("addresses").deleteMany({ _id: { $in: addressIds } });
  }
  if (userIds.length) {
    await db.collection("users").deleteMany({ _id: { $in: userIds } });
  }

  await db.collection("servicetypemasters").deleteMany({
    MasterServiceType: {
      $in: ["Electrical", "Battery", "Mobility Scooter", "Mechanical"],
    },
    seedTag: SEED_TAG,
  });

  console.log("Cleared previous demo technicians:", techIds.length);
}

async function ensureServiceTypes(db) {
  const names = ["Electrical", "Battery", "Mobility Scooter", "Mechanical"];
  const map = {};
  for (const name of names) {
    let doc = await db.collection("servicetypemasters").findOne({
      MasterServiceType: name,
    });
    if (!doc) {
      const inserted = await db.collection("servicetypemasters").insertOne({
        MasterServiceType: name,
        isActive: true,
        isDeleted: false,
        seedTag: SEED_TAG,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      doc = { _id: inserted.insertedId, MasterServiceType: name };
    }
    map[name] = doc._id;
  }
  return map;
}

async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  console.log("Connected:", MONGO_URI);

  await clearPrevious(db);
  const skillMap = await ensureServiceTypes(db);
  const passwordHash = await bcrypt.hash("Tech@123", 10);

  for (const t of TECHS) {
    const userRes = await db.collection("users").insertOne({
      email: t.email,
      password: passwordHash,
      role: "Technician",
      fullName: `${t.firstName} ${t.lastName}`,
      username: t.employeeId.toLowerCase(),
      phone: t.phone,
      isActive: true,
      isDeleted: false,
      isLocked: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      additionalInformation: { seedTag: SEED_TAG, zone: t.zone },
    });

    const personRes = await db.collection("people").insertOne({
      firstName: t.firstName,
      lastName: t.lastName,
      isActive: true,
      isDeleted: false,
      isDefault: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const contactRes = await db.collection("contacts").insertOne({
      mobileNumber: t.phone,
      phoneNumber: t.phone,
      emailId: t.email,
      isActive: true,
      isDeleted: false,
      isDefault: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const addressRes = await db.collection("addresses").insertOne({
      address: `${t.zone}, London, UK`,
      city: t.zone,
      userId: userRes.insertedId,
      isActive: true,
      isDeleted: false,
      isDefault: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection("technicians").insertOne({
      personId: personRes.insertedId,
      contactId: contactRes.insertedId,
      addressId: addressRes.insertedId,
      accountId: userRes.insertedId,
      technicianStatus: t.status,
      employeeId: t.employeeId,
      dateOfJoining: new Date("2024-01-15"),
      departmentId: null,
      contractTypeId: null,
      specializationIds: t.skills.map((s) => skillMap[s]),
      paymentFrequency: "Monthly",
      salary: t.salary,
      dutyRoster: [],
      technicianDocuments: [],
      additionalInformation: {
        seedTag: SEED_TAG,
        zone: t.zone,
        rating: t.rating,
        workload: t.workload,
        jobsToday: t.jobsToday,
        nextJob: t.nextJob,
        avgTime: t.avgTime,
        sla: t.sla,
        uiStatus: t.uiStatus,
      },
      isActive: true,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log("Seeded", t.employeeId, `${t.firstName} ${t.lastName}`);
  }

  const count = await db.collection("technicians").countDocuments({
    isDeleted: false,
  });
  console.log("Total technicians now:", count);
  console.log("Done. Demo tech password: Tech@123");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
