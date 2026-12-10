import {
  AuthRequest,
  TechnicianAuthRequest,
} from "../../middleware/auth.middleware";
import { Request, Response } from "express";
import { Technicians } from "../../models/technician-models/technician.models";
import { TicketQuations } from "../../models/ticket-quation-models/ticket.quotation.models";
import { Types } from "mongoose";

export const technicianTicketsQuotationsController = async (
  req: TechnicianAuthRequest,
  res: Response,
) => {
  try {
    console.log("Login role:", req.role);

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const filter = (req.query.filter as string) || "";
    const search = (req.query.search as string) || "";
    const quotationStatusId = req.query.quotationStatusId as string;
    const ticketStatusId = req.query.ticketStatusId as string;

    const skip = (page - 1) * limit;
    const isTechnician = req.role === "Technician";

    // =====================================================
    // ✅ ROLE BASED MATCH
    // =====================================================
    const matchQuery: any = { isDeleted: false };

    if (isTechnician) {
      if (!req.technicianId) {
        return res.status(400).json({
          success: false,
          message: "Technician user not provided.",
        });
      }

      matchQuery.technicianId = new Types.ObjectId(req.technicianId);
    } else {
      // Admin / other roles cannot see DRAFTED
      matchQuery.quotationStatusId = { $ne: "DRAFTED" };
    }

    // =====================================================
    // ✅ STATUS FILTER (ROLE SAFE)
    // =====================================================
    const technicianAllowedStatuses = [
      "DRAFTED",
      "SENT TO ADMIN",
      "SEND TO CUSTOMER",
      "SEND TO INSURANCE",
      "APPROVED",
      "REJECTED",
    ];

    const adminAllowedStatuses = [
      "SENT TO ADMIN",
      "SEND TO CUSTOMER",
      "SEND TO INSURANCE",
      "APPROVED",
      "REJECTED",
    ];

    const allowedStatuses = isTechnician
      ? technicianAllowedStatuses
      : adminAllowedStatuses;

    if (quotationStatusId && allowedStatuses.includes(quotationStatusId)) {
      matchQuery.quotationStatusId = quotationStatusId;
    }

    // =====================================================
    // 🧱 BASE PIPELINE
    // =====================================================
    const pipeline: any[] = [
      { $match: matchQuery },
      {
        $lookup: {
          from: "technicians",
          localField: "technicianId",
          foreignField: "_id",
          as: "technicianId",
        },
      },
      {
        $unwind: {
          path: "$technicianId",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "people",
          localField: "technicianId.personId",
          foreignField: "_id",
          as: "technicianPerson",
        },
      },
      {
        $unwind: {
          path: "$technicianPerson",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "contacts",
          localField: "technicianId.contactId",
          foreignField: "_id",
          as: "technicianContact",
        },
      },
      {
        $unwind: {
          path: "$technicianContact",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "servicetypemasters",
          let: { specIds: "$technicianId.specializationIds" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $in: [
                    "$_id",
                    {
                      $map: {
                        input: "$$specIds",
                        as: "id",
                        in: { $toObjectId: "$$id" },
                      },
                    },
                  ],
                },
              },
            },
          ],
          as: "technicianSpecializations",
        },
      },

      {
        $lookup: {
          from: "customerticketbases",
          localField: "ticketId",
          foreignField: "_id",
          as: "ticket",
        },
      },
      { $unwind: { path: "$ticket", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "servicerequestpriopritymodels",
          localField: "ticket.priorityId", // correct field
          foreignField: "_id",
          as: "ticketPrioprity",
        },
      },
      {
        $unwind: {
          path: "$ticketPrioprity",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "ticketstatuses",
          localField: "ticket.ticketStatusId",
          foreignField: "_id",
          as: "ticketStatusDetails",
        },
      },
      {
        $unwind: {
          path: "$ticketStatusDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "customerbases",
          localField: "ticket.customerId",
          foreignField: "_id",
          as: "customer",
        },
      },
      { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: "people",
          localField: "customer.personId",
          foreignField: "_id",
          as: "person",
        },
      },
      { $unwind: { path: "$person", preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: "contacts",
          localField: "customer.contactId",
          foreignField: "_id",
          as: "contact",
        },
      },
      {
        $unwind: {
          path: "$contact",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "customervehiclemodels",
          localField: "ticket.vehicleId",
          foreignField: "_id",
          as: "vehicle",
        },
      },
      {
        $unwind: {
          path: "$vehicle",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "vechiclebrands",
          localField: "vehicle.vehicleBrandId",
          foreignField: "_id",
          as: "vehicleBrand",
        },
      },
      {
        $unwind: {
          path: "$vehicleBrand",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "vechiclemodels",
          localField: "vehicle.vehicleModelId",
          foreignField: "_id",
          as: "vehicleModel",
        },
      },
      {
        $unwind: {
          path: "$vehicleModel",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "parts",
          localField: "partsList",
          foreignField: "_id",
          as: "partsDetails",
        },
      },
      {
        $addFields: {
          originalPartsList: "$partsList",
        },
      },
    ];

    // =====================================================
    // 🔎 SEARCH FILTER
    // =====================================================
    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { "ticket.ticketCode": { $regex: search, $options: "i" } },
            { "ticket.issue_Details": { $regex: search, $options: "i" } },
            { "person.firstName": { $regex: search, $options: "i" } },
            { "person.lastName": { $regex: search, $options: "i" } },
          ],
        },
      });
    }

    // Ticket Status Filter
    if (ticketStatusId && Types.ObjectId.isValid(ticketStatusId)) {
      pipeline.push({
        $match: {
          "ticket.ticketStatusId": new Types.ObjectId(ticketStatusId),
        },
      });
    }

    // =====================================================
    // 🔢 COUNT PIPELINE
    // =====================================================
    const countPipeline = [...pipeline, { $count: "total" }];
    const countResult = await TicketQuations.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    // =====================================================
    // 📄 PAGINATION
    // =====================================================
    pipeline.push({ $sort: { createdAt: -1 } });

    if (filter !== "all") {
      pipeline.push({ $skip: skip });
      pipeline.push({ $limit: limit });
    }

    // =====================================================
    // 🎯 FINAL PROJECTION
    // =====================================================
    pipeline.push({
      $project: {
        quotationAutoId: 1,
        labourTotalBill: 1,
        netTotal: 1,
        createdAt: 1,
        quotationStatus: "$quotationStatusId",
        technician: {
          _id: "$technicianId._id",
          technicianFirstName: "$technicianPerson.firstName",
          technicianLastName: "$technicianPerson.lastName",
          technicianPhoneNumber: "$technicianContact.phoneNumber",
          technicianSpecializations:
            "$technicianSpecializations.MasterServiceType",
        },
        ticket: {
          _id: "$ticket._id",
          ticketCode: "$ticket.ticketCode",
          issue_Details: "$ticket.issue_Details",
          decision: "$ticket.decisionId",
          ticketStatus: {
            $ifNull: [
              "$ticketStatusDetails.label",
              "$ticketStatusDetails.code",
            ],
          },
        },
        ticketPrioprity: {
          serviceRequestPrioprity: "$ticketPrioprity.serviceRequestPrioprity",
          backgroundColor: "$ticketPrioprity.backgroundColor",
        },
        customer: {
          _id: "$customer._id",
          firstName: "$person.firstName",
          lastName: "$person.lastName",
          email: "$contact.emailId",
        },

        vehicle: {
          brandName: "$vehicleBrand.brandName",
          modelName: "$vehicleModel.modelName",
        },
      },
    });

    const quotations = await TicketQuations.aggregate(pipeline);

    return res.status(200).json({
      success: true,
      message: "Quotations fetched successfully",
      data: quotations,
      pagination:
        filter === "all"
          ? null
          : {
              total,
              page,
              limit,
              pages: Math.ceil(total / limit),
            },
    });
  } catch (error) {
    console.error("Technician Ticket quotations Error:", error);
    return res.status(500).json({
      success: false,
      message: "Technician quotations fetch failed.",
    });
  }
};
