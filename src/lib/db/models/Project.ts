import mongoose, { Schema, type InferSchemaType, type Model, models } from "mongoose"

const ProjectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, unique: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
)

export type ProjectDoc = InferSchemaType<typeof ProjectSchema> & { _id: mongoose.Types.ObjectId }

export const Project: Model<ProjectDoc> =
  (models.Project as Model<ProjectDoc>) || mongoose.model<ProjectDoc>("Project", ProjectSchema)

