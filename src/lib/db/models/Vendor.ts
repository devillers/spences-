import mongoose, { Schema, type InferSchemaType, type Model, models } from "mongoose"

const VendorSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, unique: true },
    isActive: { type: Boolean, required: true, default: true }
  },
  { timestamps: true }
)

export type VendorDoc = InferSchemaType<typeof VendorSchema> & { _id: mongoose.Types.ObjectId }

export const Vendor: Model<VendorDoc> =
  (models.Vendor as Model<VendorDoc>) || mongoose.model<VendorDoc>("Vendor", VendorSchema)

