import { Record } from "../models/Record.js";
import { z } from "zod";

//----------------------------------

const recordSchema = z.object({
  amount: z
    .number({
      required_error: "Amount is required",
      invalid_type_error: "Amount must be a number",
    })
    .positive("Amount must be greater than 0"),
  type: z.enum(["income", "expense"], {
    required_error: "Type is required",
    invalid_type_error: "Type must be income or expense",
  }),
  category: z
    .string({ required_error: "Category is required" })
    .trim()
    .min(1, "Category is required"),
  date: z
    .string({ required_error: "Date is required" })
    .refine((val) => !isNaN(Date.parse(val)), {
      message: "Invalid date format",
    }),
  notes: z.string().optional(),
});

const updateRecordSchema = recordSchema.partial();

//----------------------------------
const createRecord = async (req, res, next) => {
  try {
    const result = recordSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: result.error.errors.map((e) => e.message),
      });
    }

    const { amount, type, category, date, notes } = result.data;

    const record = await Record.create({
      amount,
      type,
      category,
      date: new Date(date),
      notes,
      createdBy: req.user.id,
    });
    res.status(201).json({
      message: "Record created",
      record,
    });
  } catch (error) {
    next(error);
  }
};

const getRecords = async (req, res, next) => {
  try {
    const {
      type,
      category,
      startDate,
      endDate,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = { createdBy: req.user.id };

    if (type) filter.type = type;
    if (category) filter.category = category;

    if (startDate || endDate) {
      filter.date = {};

      if (startDate) filter.date.$gte = new Date(startDate);

      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    const pageNumber = Math.max(parseInt(page) || 1, 1);
    const limitNumber = Math.min(parseInt(limit) || 10, 50);

    const skip = (pageNumber - 1) * limitNumber;

    const totalRecords = await Record.countDocuments(filter);

    const records = await Record.find(filter)
      .sort({ date: -1 })
      .skip(skip)
      .limit(limitNumber)
      .select("-__v");

    res.json({
      totalRecords,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalRecords / limitNumber),
      records,
    });
  } catch (error) {
    next(error);
  }
};

const updateRecord = async (req, res, next) => {
  try {
    const result = updateRecordSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: result.error.errors.map((e) => e.message),
      });
    }
    const record = await Record.findOne({
      _id: req.params.id,
      createdBy: req.user.id,
    });
    if (!record) {
      return res.status(404).json({ message: "Record not found" });
    }

    const { amount, type, category, date, notes } = result.data;
    if (amount !== undefined) record.amount = amount;
    if (type !== undefined) record.type = type;
    if (category !== undefined) record.category = category;
    if (date !== undefined) record.date = new Date(date);
    if (notes !== undefined) record.notes = notes;
    await record.save();
    res.json({
      message: "Record updated",
      record,
    });
  } catch (error) {
    next(error);
  }
};

const deleteRecord = async (req, res, next) => {
  try {
    const record = await Record.findOneAndDelete({
      _id: req.params.id,
      createdBy: req.user.id,
    });
    if (!record) {
      return res.status(404).json({ message: "Record not found" });
    }
    res.json({ message: "Record deleted", record });
  } catch (error) {
    next(error);
  }
};

export { createRecord, getRecords, updateRecord, deleteRecord };
