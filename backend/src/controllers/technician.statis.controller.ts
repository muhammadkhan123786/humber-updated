import { Technicians } from "../models/technician-models/technician.models";
import { TechnicianMgmtJob } from "../models/technician-models/technician.mgmt.job.models";
import { Request, Response } from "express";

const percentage = (current: number, last: number) => {
  if (last === 0) {
    if (current === 0) return 0;
    return 100;
  }
  return Math.round(((current - last) / last) * 100);
};

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export const getTechnicianDashboardSummary = async (
  req: Request,
  res: Response,
) => {
  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = addDays(todayStart, 1);
    const last7Start = addDays(todayStart, -6);
    const next7End = addDays(todayStart, 7);
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      0,
      23,
      59,
      59,
    );

    const technicians = await Technicians.find({ isDeleted: { $ne: true } })
      .populate("personId", "firstName lastName")
      .populate("contactId", "mobileNumber phoneNumber emailId")
      .populate("specializationIds", "MasterServiceType")
      .lean();

    const totalCurrent = technicians.length;
    const totalLastMonth = technicians.filter((t: any) => {
      const created = t.createdAt ? new Date(t.createdAt) : null;
      return (
        created && created >= startOfLastMonth && created <= endOfLastMonth
      );
    }).length;

    const activeCurrent = technicians.filter((t: any) => t.isActive).length;
    const activeLastMonth = technicians.filter((t: any) => {
      const created = t.createdAt ? new Date(t.createdAt) : null;
      return (
        t.isActive &&
        created &&
        created >= startOfLastMonth &&
        created <= endOfLastMonth
      );
    }).length;

    const available = technicians.filter(
      (t: any) => t.technicianStatus === "Available",
    ).length;
    const busy = technicians.filter(
      (t: any) => t.technicianStatus === "Busy",
    ).length;

    const jobs = await TechnicianMgmtJob.find({
      isDeleted: false,
    }).lean();

    const jobsToday = jobs.filter((j) => {
      const s = new Date(j.scheduledStart);
      return s >= todayStart && s < todayEnd;
    });

    const jobsLast7 = jobs.filter((j) => {
      const s = new Date(j.scheduledStart);
      return s >= last7Start && s < todayEnd;
    });

    const jobsNext7 = jobs.filter((j) => {
      const s = new Date(j.scheduledStart);
      return s >= todayStart && s < next7End;
    });

    const jobsThisMonth = jobs.filter((j) => {
      const s = new Date(j.scheduledStart);
      return s >= startOfThisMonth;
    });

    const jobsLastMonth = jobs.filter((j) => {
      const s = new Date(j.scheduledStart);
      return s >= startOfLastMonth && s <= endOfLastMonth;
    });

    const activeJobs = jobs.filter((j) =>
      ["Assigned", "En Route", "In Progress", "Paused", "Overdue"].includes(
        j.status,
      ),
    ).length;

    const activeJobsLastMonth = jobsLastMonth.filter((j) =>
      ["Assigned", "En Route", "In Progress", "Paused", "Overdue"].includes(
        j.status,
      ),
    ).length;

    const completedJobs = jobs.filter((j) => j.status === "Completed");
    const onTimeCompleted = completedJobs.filter((j) => j.onTime).length;
    const onTimePct =
      completedJobs.length > 0
        ? Math.round((onTimeCompleted / completedJobs.length) * 100)
        : 0;

    const completedLastMonth = jobsLastMonth.filter(
      (j) => j.status === "Completed",
    );
    const onTimeLastMonth = completedLastMonth.filter((j) => j.onTime).length;
    const onTimePctLast =
      completedLastMonth.length > 0
        ? Math.round((onTimeLastMonth / completedLastMonth.length) * 100)
        : 0;

    const ratings = technicians
      .map((t: any) => Number(t.additionalInformation?.rating))
      .filter((n) => !Number.isNaN(n) && n > 0);
    const avgRating =
      ratings.length > 0
        ? Number(
            (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2),
          )
        : 0;

    const jobStatusOrder = [
      "Assigned",
      "En Route",
      "In Progress",
      "Paused",
      "Completed",
      "Overdue",
    ] as const;

    const jobStatusCounts = jobStatusOrder.map((status) => ({
      status,
      totalJobs: jobs.filter((j) => j.status === status).length,
    }));

    const durationSamples = jobs
      .map((j) => j.durationMinutes)
      .filter((n) => typeof n === "number" && n > 0);
    const avgJobDuration =
      durationSamples.length > 0
        ? Math.round(
            durationSamples.reduce((a, b) => a + b, 0) / durationSamples.length,
          )
        : 0;

    const etaAccuracy =
      completedJobs.length > 0
        ? Math.round(
            (completedJobs.filter((j) => j.onTime).length /
              completedJobs.length) *
              100,
          )
        : 0;

    // 7-day chart: historical = that day last week window; forecast = same weekday next week scheduled
    const chartSeries = [];
    for (let i = -6; i <= 0; i++) {
      const day = addDays(todayStart, i);
      const dayEnd = addDays(day, 1);
      const historical = jobs.filter((j) => {
        const s = new Date(j.scheduledStart);
        return s >= day && s < dayEnd;
      }).length;
      const futureDay = addDays(todayStart, i + 7);
      const futureEnd = addDays(futureDay, 1);
      const forecast = jobs.filter((j) => {
        const s = new Date(j.scheduledStart);
        return s >= futureDay && s < futureEnd;
      }).length;
      chartSeries.push({
        day: DAY_LABELS[day.getDay()],
        historical,
        forecast,
      });
    }

    // Peak days from next 7
    const next7ByDay: Record<string, number> = {};
    for (let i = 0; i < 7; i++) {
      const day = addDays(todayStart, i);
      const dayEnd = addDays(day, 1);
      const label = DAY_LABELS[day.getDay()];
      next7ByDay[label] = jobs.filter((j) => {
        const s = new Date(j.scheduledStart);
        return s >= day && s < dayEnd;
      }).length;
    }
    const peakDays = Object.entries(next7ByDay)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .filter(([, c]) => c > 0)
      .map(([d]) => d);

    const zoneLoad: Record<string, number> = {};
    jobsToday
      .filter((j) =>
        ["Assigned", "En Route", "In Progress", "Paused", "Overdue"].includes(
          j.status,
        ),
      )
      .forEach((j) => {
        zoneLoad[j.zone] = (zoneLoad[j.zone] || 0) + 1;
      });
    const overloadZone =
      Object.entries(zoneLoad).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    const specializationCoverage: Record<string, number> = {};
    technicians.forEach((t: any) => {
      (t.specializationIds || []).forEach((s: any) => {
        const name = s?.MasterServiceType || "Other";
        specializationCoverage[name] = (specializationCoverage[name] || 0) + 1;
      });
    });

    const techRows = technicians.map((t: any) => {
      const techJobs = jobs.filter(
        (j) => String(j.technicianId) === String(t._id),
      );
      const techJobsToday = techJobs.filter((j) => {
        const s = new Date(j.scheduledStart);
        return s >= todayStart && s < todayEnd;
      });
      const openToday = techJobsToday.filter((j) =>
        ["Assigned", "En Route", "In Progress", "Paused", "Overdue"].includes(
          j.status,
        ),
      );
      const capacity = 5;
      const workload = Math.min(
        100,
        Math.round((openToday.length / capacity) * 100),
      );

      const nextJobDoc = openToday
        .slice()
        .sort(
          (a, b) =>
            new Date(a.scheduledStart).getTime() -
            new Date(b.scheduledStart).getTime(),
        )[0];

      const nextJob = nextJobDoc
        ? new Date(nextJobDoc.scheduledStart).toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "—";

      const durations = techJobs
        .map((j) => j.durationMinutes)
        .filter((n) => n > 0);
      const avgTime =
        durations.length > 0
          ? `${Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)} min`
          : "—";

      const overdueCount = techJobs.filter((j) => j.status === "Overdue").length;
      const lateCompleted = techJobs.filter(
        (j) => j.status === "Completed" && !j.onTime,
      ).length;
      const sla =
        overdueCount >= 2 || lateCompleted >= 2
          ? "High"
          : overdueCount === 1 || lateCompleted === 1
            ? "Medium"
            : "Low";

      let uiStatus = "Available";
      if (openToday.some((j) => j.status === "In Progress")) uiStatus = "On Job";
      else if (openToday.some((j) => j.status === "En Route"))
        uiStatus = "Traveling";
      else if (openToday.some((j) => j.status === "Paused")) uiStatus = "Break";
      else if (t.technicianStatus === "Busy" && openToday.length)
        uiStatus = "On Job";
      else if (!techJobsToday.length && t.technicianStatus === "Available")
        uiStatus = "Available";
      else if (!openToday.length && t.technicianStatus === "Available")
        uiStatus = "Available";
      else if (!openToday.length) uiStatus = "Off Duty";

      const zone =
        t.additionalInformation?.zone ||
        techJobsToday[0]?.zone ||
        techJobs[0]?.zone ||
        "—";

      const name = `${t.personId?.firstName || ""} ${t.personId?.lastName || ""}`.trim();

      return {
        technicianId: String(t._id),
        employeeId: t.employeeId,
        name,
        zone,
        workload,
        jobsToday: techJobsToday.length,
        activeOpenJobs: openToday.length,
        nextJob,
        avgTime,
        sla,
        uiStatus,
        rating: Number(t.additionalInformation?.rating) || 0,
        phone: t.contactId?.mobileNumber || t.contactId?.phoneNumber || "—",
        specs: (t.specializationIds || [])
          .map((s: any) => s?.MasterServiceType)
          .filter(Boolean),
      };
    });

    const avgUtilization =
      techRows.length > 0
        ? Math.round(
            techRows.reduce((s, r) => s + r.workload, 0) / techRows.length,
          )
        : 0;

    const availabilityToday = {
      Available: techRows.filter((r) => r.uiStatus === "Available").length,
      "On Job": techRows.filter((r) => r.uiStatus === "On Job").length,
      Break: techRows.filter((r) => r.uiStatus === "Break").length,
      "Off Duty": techRows.filter((r) => r.uiStatus === "Off Duty").length,
      Traveling: techRows.filter((r) => r.uiStatus === "Traveling").length,
    };

    const schedule = techRows.slice(0, 3).map((row) => {
      const techJobsToday = jobs.filter((j) => {
        if (String(j.technicianId) !== row.technicianId) return false;
        const s = new Date(j.scheduledStart);
        return s >= todayStart && s < todayEnd;
      });
      const blocks = techJobsToday.map((j) => {
        const start = new Date(j.scheduledStart);
        const end = new Date(j.scheduledEnd);
        const startHour = start.getHours() + start.getMinutes() / 60;
        const endHour = end.getHours() + end.getMinutes() / 60;
        const gridStart = Math.max(0, Math.min(8, startHour - 9));
        const gridEnd = Math.max(gridStart + 0.5, Math.min(9, endHour - 9));
        return {
          label: j.specialization,
          status: j.status,
          start: Number(gridStart.toFixed(2)),
          span: Number((gridEnd - gridStart).toFixed(2)),
          jobCode: j.jobCode,
        };
      });
      return {
        technicianId: row.technicianId,
        name: row.name,
        blocks,
      };
    });

    const overdueJobs = jobs.filter((j) => j.status === "Overdue");
    const delayedToday = jobsToday.filter((j) => j.status === "Overdue");
    const urgentAttention: string[] = [];
    if (delayedToday.length) {
      const zones = Array.from(new Set(delayedToday.map((j) => j.zone)));
      urgentAttention.push(
        `${delayedToday.length} delayed job${delayedToday.length > 1 ? "s" : ""} in ${zones.join(", ")}`,
      );
    }
    const missedSla = completedJobs.filter((j) => !j.onTime).length;
    if (missedSla) {
      urgentAttention.push(
        `${missedSla} missed SLA completion${missedSla > 1 ? "s" : ""}`,
      );
    }
    techRows
      .filter((r) => r.workload >= 100)
      .forEach((r) => {
        urgentAttention.push(`${r.name} at ${r.workload}% workload`);
      });

    const recommendations: string[] = [];
    const overloaded = techRows.filter((r) => r.workload >= 95);
    const underutilized = techRows.filter(
      (r) => r.workload <= 40 && r.uiStatus === "Available",
    );
    if (overloaded.length && underutilized.length) {
      recommendations.push(
        `Reassign ${Math.min(2, overloaded[0].activeOpenJobs)} job${Math.min(2, overloaded[0].activeOpenJobs) === 1 ? "" : "s"} from ${overloaded[0].name}`,
      );
    }
    if (overloadZone && underutilized.length) {
      recommendations.push(
        `Move one technician to ${overloadZone}`,
      );
    }
    if (peakDays.length) {
      const topSpec = Object.entries(specializationCoverage).sort(
        (a, b) => b[1] - a[1],
      )[0]?.[0];
      if (topSpec) {
        recommendations.push(
          `Pre-stage ${topSpec} kits for ${peakDays.join("–")} peak`,
        );
      }
    }

    const firstTimeFixPct =
      completedJobs.length > 0
        ? Math.round(
            (completedJobs.filter(
              (j) =>
                j.onTime &&
                (avgJobDuration === 0 || j.durationMinutes <= avgJobDuration),
            ).length /
              completedJobs.length) *
              100,
          )
        : 0;

    const travelBuffer =
      durationSamples.length > 0
        ? Math.max(
            8,
            Math.round(
              durationSamples.reduce((a, b) => a + b, 0) /
                durationSamples.length /
                4,
            ),
          )
        : 0;

    res.json({
      total: {
        current: totalCurrent,
        lastMonth: totalLastMonth,
        percentage: percentage(totalCurrent, totalLastMonth),
      },
      active: {
        current: activeCurrent,
        lastMonth: activeLastMonth,
        percentage: percentage(activeCurrent, activeLastMonth),
      },
      status: {
        available,
        busy,
        availableSharePct:
          totalCurrent > 0
            ? Math.round((available / totalCurrent) * 100)
            : 0,
      },
      kpis: {
        activeJobs,
        activeJobsPercentage: percentage(activeJobs, activeJobsLastMonth || 0),
        avgRating,
        avgRatingPercentage: null,
        onTimeCompletion: onTimePct,
        onTimeCompletionDeltaPp: onTimePct - onTimePctLast,
        workloadUtilization: avgUtilization,
        workloadUtilizationDeltaPp: 0,
      },
      jobStatusCounts,
      timing: {
        avgJobDurationMinutes: avgJobDuration,
        etaAccuracy,
        firstTimeFixPct,
        travelBufferMinutes: travelBuffer,
      },
      workloadSeries: chartSeries,
      insights: {
        expectedJobsNext7Days: jobsNext7.length,
        peakDays,
        overloadZone,
      },
      specializationCoverage: Object.entries(specializationCoverage).map(
        ([name, value]) => ({ name, value }),
      ),
      availabilityToday,
      urgentAttention,
      recommendations,
      schedule,
      technicians: techRows,
      meta: {
        jobsTotal: jobs.length,
        jobsToday: jobsToday.length,
        jobsLast7: jobsLast7.length,
        overdueTotal: overdueJobs.length,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Technician dashboard summary failed" });
  }
};
