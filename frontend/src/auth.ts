import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Credentials from "next-auth/providers/credentials"

export const { handlers, signIn, signOut, auth } = NextAuth({
    trustHost: true,
    providers: [
        Google({
            clientId: process.env.AUTH_GOOGLE_ID,
            clientSecret: process.env.AUTH_GOOGLE_SECRET,
            authorization: {
                params: {
                    prompt: "consent",
                    access_type: "offline",
                    response_type: "code"
                }
            }
        }),
        Credentials({
            name: "Test Account",
            credentials: {
                email: { label: "Email", type: "email", placeholder: "test@example.com" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                // DEV environment only backdoor
                if (process.env.NODE_ENV === "development" && credentials?.email === "test@example.com" && credentials?.password === "test") {
                    return { id: "1", name: "Test User", email: "test@example.com" }
                }
                return null
            }
        }),
    ],
    callbacks: {
        async signIn({ user, account, profile }) {
            if (account?.provider === "credentials") return true;

            const allowedEmails = (process.env.ALLOWED_EMAILS || "").split(",").map(e => e.trim());
            if (allowedEmails.length === 0 || (user.email && allowedEmails.includes(user.email))) {
                return true;
            }
            return false;
        }
    },
    pages: {
        signIn: '/login',
    }
})
