import mongoose, { Schema, type InferSchemaType, type Model, models } from "mongoose"

export type UserRole = "admin" | "user"
export type UserStatus = "pending" | "approved" | "rejected"
export type ProjectPermissionLevel = "viewer" | "editor"

const PasswordResetSchema = new Schema(
  {
    tokenHash: { type: String, trim: true },
    expiresAt: { type: Date },
    requestedAt: { type: Date }
  },
  { _id: false }
)

const ProjectPermissionSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    level: { type: String, enum: ["viewer", "editor"], required: true }
  },
  { _id: false }
)

const UserSchema = new Schema(
  {
    name: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "user"], default: "user", required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", required: true },
    isActive: { type: Boolean, default: true, required: true },
    projectPermissions: { type: [ProjectPermissionSchema], default: [] },
    passwordReset: { type: PasswordResetSchema },
    approvedAt: { type: Date },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
)

export type UserDoc = InferSchemaType<typeof UserSchema> & { _id: mongoose.Types.ObjectId }

export const User: Model<UserDoc> = (models.User as Model<UserDoc>) || mongoose.model<UserDoc>("User", UserSchema)
