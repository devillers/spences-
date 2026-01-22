import mongoose from "mongoose"

declare global {
  // eslint-disable-next-line no-var
  var __mongooseConn:
    | { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null; uri: string | null }
    | undefined
}

const cached = global.__mongooseConn ?? { conn: null, promise: null, uri: null }
global.__mongooseConn = cached

export async function dbConnect() {
  if (cached.conn) return cached.conn
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error("Missing MONGODB_URI")

  if (cached.uri && cached.uri !== uri) {
    try {
      await mongoose.disconnect()
    } catch {
      // ignore
    }
    cached.conn = null
    cached.promise = null
  }
  cached.uri = uri

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false
      })
      .then((m) => m)
  }
  cached.conn = await cached.promise
  return cached.conn
}
