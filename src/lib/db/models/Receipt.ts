import mongoose, { Schema, type InferSchemaType, type Model, models } from "mongoose"

const ReceiptSchema = new Schema(
  {
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    fileUrl: { type: String, required: true },
    originalFileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    ocrModelId: { type: String },
    analyzedAt: { type: Date },
    extracted: {
      merchantName: { type: String },
      transactionDate: { type: Date },
      subtotal: { type: Number },
      tax: { type: Number },
      total: { type: Number },
      currency: { type: String }
    },
    raw: { type: Schema.Types.Mixed }
  },
  { timestamps: true }
)

export type ReceiptDoc = InferSchemaType<typeof ReceiptSchema> & { _id: mongoose.Types.ObjectId }

export const Receipt: Model<ReceiptDoc> =
  (models.Receipt as Model<ReceiptDoc>) || mongoose.model<ReceiptDoc>("Receipt", ReceiptSchema)

