import mongoose, { Schema, type InferSchemaType, type Model, models } from "mongoose"

const CategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, unique: true },
    isActive: { type: Boolean, required: true, default: true }
  },
  { timestamps: true }
)

export type CategoryDoc = InferSchemaType<typeof CategorySchema> & { _id: mongoose.Types.ObjectId }

export const Category: Model<CategoryDoc> =
  (models.Category as Model<CategoryDoc>) || mongoose.model<CategoryDoc>("Category", CategorySchema)

