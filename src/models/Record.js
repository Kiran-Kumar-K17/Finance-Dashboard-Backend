import mongoose, { Schema } from "mongoose";

const RecordSchema = new Schema(
  {
    amount: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: ["income", "expense"],
      required: true,
    },
    category: {
      type: String,
      required: true,
    },

    date: {
      type: Date,
      required: true,
    },

    notes: String,

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);
export const Record = mongoose.model("Record", RecordSchema);
