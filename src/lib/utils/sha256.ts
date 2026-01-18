import { createHash } from "crypto"

export function sha256Hex(data: string | Buffer) {
  return createHash("sha256").update(data).digest("hex")
}

