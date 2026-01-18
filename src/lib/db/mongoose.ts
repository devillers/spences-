import mongoose from "mongoose"

declare global {
  // eslint-disable-next-line no-var
  var __mongooseConn: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null } | undefined
}

const cached = global.__mongooseConn ?? { conn: null, promise: null }
global.__mongooseConn = cached

export async function dbConnect() {
  if (cached.conn) return cached.conn
  if (!process.env.MONGODB_URI) throw new Error("Missing MONGODB_URI")

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.MONGODB_URI, {
        bufferCommands: false
      })
      .then((m) => m)
  }
  cached.conn = await cached.promise
  return cached.conn
}

