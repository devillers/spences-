import type { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { dbConnect } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models/User"

const CredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
})

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        const parsed = CredentialsSchema.safeParse(credentials)
        if (!parsed.success) return null

        await dbConnect()
        const user = await User.findOne({ email: parsed.data.email.toLowerCase().trim() }).lean()
        if (!user) return null
        if (!user.isActive) return null

        const ok = await bcrypt.compare(parsed.data.password, user.passwordHash)
        if (!ok) return null

        return {
          id: user._id.toString(),
          email: user.email,
          name: user.name ?? user.email,
          role: user.role,
          status: user.status
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.status = user.status
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        if (token.id) session.user.id = token.id
        if (token.role) session.user.role = token.role
        if (token.status) session.user.status = token.status
      }
      return session
    }
  }
}
