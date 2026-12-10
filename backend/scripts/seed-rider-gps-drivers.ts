/**
 * Create 3 Driver logins linked (by phone) to existing RiderMgmtOps,
 * then ping Hull-area GPS so the admin map shows live pins.
 *
 * Usage: npx ts-node scripts/seed-rider-gps-drivers.ts
 */
import "dotenv/config";
import mongoose from "mongoose";
import { User } from "../src/models/user.models";
import { DriverModel } from "../src/models/driver/driver.models";
import { RiderMgmtOps } from "../src/models/rider/rider.mgmt.delivery.models";

const MONGO = process.env.MONGO_URI || "mongodb://localhost:27017/humber";
const PASSWORD = "Rider@123";

const DEMO = [
  {
    riderAutoId: "RDR-1001",
    email: "rider1001@humber.com",
    lat: 53.7701,
    lng: -0.3352,
  },
  {
    riderAutoId: "RDR-1003",
    email: "rider1003@humber.com",
    lat: 53.7588,
    lng: -0.3015,
  },
  {
    riderAutoId: "RDR-1005",
    email: "rider1005@humber.com",
    lat: 53.7455,
    lng: -0.3488,
  },
];

async function main() {
  await mongoose.connect(MONGO);
  console.log("Connected", MONGO);

  for (const row of DEMO) {
    const ops = await RiderMgmtOps.findOne({
      riderAutoId: row.riderAutoId,
      isDeleted: false,
    });
    if (!ops) {
      console.warn("Skip — ops missing", row.riderAutoId);
      continue;
    }

    let user = await User.findOne({ email: row.email });
    if (!user) {
      user = await User.create({
        email: row.email,
        password: PASSWORD,
        role: "Driver",
        fullName: ops.riderName,
        phone: ops.phone,
        isActive: true,
        isDeleted: false,
      });
      console.log("Created user", row.email);
    } else {
      user.role = "Driver";
      user.isActive = true;
      user.isDeleted = false;
      user.password = PASSWORD;
      user.phone = ops.phone;
      await user.save();
      console.log("Updated user", row.email);
    }

    let driver = await DriverModel.findOne({ accountId: user._id });
    if (!driver) {
      driver = await DriverModel.create({
        personalInfo: {
          firstName: ops.riderName.split(" ")[0] || "Rider",
          lastName: ops.riderName.split(" ").slice(1).join(" ") || "Demo",
        },
        accountId: user._id,
        contactDetails: {
          phoneNumber: ops.phone,
          dateOfBirth: new Date("1995-01-15"),
        },
        address: {
          address: "Hull",
          city: "Hull",
          state: "England",
          zipCode: "HU1 1AA",
        },
        driverLicenseDetails: {
          licenseNumber: `LIC-${row.riderAutoId}`,
          expiryDate: new Date("2030-12-31"),
          experience: 3,
        },
        isActive: true,
        isDeleted: false,
        isVerified: true,
      } as any);
      console.log("Created driver profile", row.riderAutoId);
    } else {
      (driver as any).contactDetails = {
        ...((driver.contactDetails as any) || {}),
        phoneNumber: ops.phone,
        dateOfBirth:
          (driver.contactDetails as any)?.dateOfBirth || new Date("1995-01-15"),
      };
      driver.isVerified = true;
      driver.isActive = true;
      driver.isDeleted = false;
      await driver.save();
      console.log("Updated driver profile", row.riderAutoId);
    }

    ops.lastLatitude = row.lat;
    ops.lastLongitude = row.lng;
    ops.lastAccuracyMeters = 15;
    ops.lastLocationAt = new Date();
    ops.lastLocationSource = "WEB";
    ops.currentLocation = `${row.lat.toFixed(5)}, ${row.lng.toFixed(5)}`;
    await ops.save();
    console.log("GPS set", row.riderAutoId, row.lat, row.lng);
  }

  console.log("\nLogin (Driver):");
  for (const row of DEMO) {
    console.log(`  ${row.email} / ${PASSWORD}`);
  }
  console.log(
    "\nAfter Driver login + location allow, map keeps updating via RiderLiveLocationShare.",
  );
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
