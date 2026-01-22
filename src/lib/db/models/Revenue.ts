import mongoose, { Schema, type InferSchemaType, type Model, models } from "mongoose"

const RevenueSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: Date, required: true },
    label: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    currency: { type: String, default: "EUR", trim: true },
    amountHT: { type: Number },
    vatRate: { type: Number },
    amountVAT: { type: Number },
    amountTTC: { type: Number, required: true },
    amountBaseEUR: { type: Number },
    fxRate: { type: Number },
    fxDate: { type: String, trim: true },
    paymentMethod: { type: String, trim: true }
  },
  { timestamps: true }
)

export type RevenueDoc = InferSchemaType<typeof RevenueSchema> & { _id: mongoose.Types.ObjectId }

export const Revenue: Model<RevenueDoc> =
  (models.Revenue as Model<RevenueDoc>) || mongoose.model<RevenueDoc>("Revenue", RevenueSchema)
