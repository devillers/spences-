import mongoose, { Schema, type InferSchemaType, type Model, models } from "mongoose"

const ExpenseSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: Date, required: true },
    category: { type: String, trim: true },
    vendor: { type: String, trim: true },
    description: { type: String, trim: true },
    currency: { type: String, default: "EUR", trim: true },
    amountHT: { type: Number },
    vatRate: { type: Number },
    amountVAT: { type: Number },
    amountTTC: { type: Number, required: true },
    amountBaseEUR: { type: Number },
    fxRate: { type: Number },
    fxDate: { type: String, trim: true },
    paymentMethod: { type: String, trim: true },
    receiptId: { type: Schema.Types.ObjectId, ref: "Receipt" }
  },
  { timestamps: true }
)

export type ExpenseDoc = InferSchemaType<typeof ExpenseSchema> & { _id: mongoose.Types.ObjectId }

export const Expense: Model<ExpenseDoc> =
  (models.Expense as Model<ExpenseDoc>) || mongoose.model<ExpenseDoc>("Expense", ExpenseSchema)
