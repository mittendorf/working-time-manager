import { signIn } from "@/auth"

export default function LoginPage() {
    const isDev = process.env.NODE_ENV === "development";

    return (
        <div className="min-h-[80vh] flex items-center justify-center">
            <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg text-center">
                <h2 className="mt-6 text-3xl font-extrabold text-gray-900 mb-8">
                    Sign in to your account
                </h2>
                <div className="space-y-4">
                    <form
                        action={async () => {
                            "use server"
                            await signIn("google", { redirectTo: "/" })
                        }}
                    >
                        <button
                            type="submit"
                            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                        >
                            Sign in with Google
                        </button>
                    </form>

                    {isDev && (
                        <form
                            action={async () => {
                                "use server"
                                await signIn("credentials", { email: "test@example.com", password: "test", redirectTo: "/" })
                            }}
                        >
                            <button
                                type="submit"
                                className="w-full flex justify-center py-3 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none transition-colors"
                            >
                                Sign in as Test User (Dev Only)
                            </button>
                        </form>
                    )}
                </div>
                <p className="mt-6 text-sm text-gray-500">
                    Only authorized emails are allowed to sign in.
                </p>
            </div>
        </div>
    )
}
