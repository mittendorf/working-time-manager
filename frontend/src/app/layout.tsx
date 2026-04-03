import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { auth, signIn, signOut } from "@/auth";
import Link from "next/link";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Working Time Manager",
  description: "Manage your project working times and budgets.",
  robots: {
    index: false,
    follow: false,
  },
};

import { redirect } from "next/navigation";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen bg-gray-50 flex flex-col">
          <header className="bg-white border-b sticky top-0 z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between h-16 items-center">
                <div className="flex">
                  <Link href="/" className="flex-shrink-0 flex items-center font-bold text-xl text-blue-600">
                    WTM Dashboard
                  </Link>
                  {session && (
                    <nav className="ml-6 flex items-center space-x-4">
                      <Link href="/" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                        Dashboard
                      </Link>
                      <Link href="/projects" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                        Projects
                      </Link>
                      <Link href="/projects/archived" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium text-nowrap">
                        Archived Projects
                      </Link>
                    </nav>
                  )}
                </div>
                <div className="flex items-center">
                  {session ? (
                    <div className="flex items-center space-x-4">
                      <span className="text-sm text-gray-700">{session.user?.email}</span>
                      <form action={async () => {
                        "use server"
                        await signOut()
                      }}>
                        <button type="submit" className="text-sm text-red-600 hover:text-red-800 font-medium font-semibold p-2 border rounded border-red-200 hover:bg-red-50 transition-colors">
                          Sign out
                        </button>
                      </form>
                    </div>
                  ) : (
                    <form action={async () => {
                      "use server"
                      await signIn("google")
                    }}>
                      <button type="submit" className="bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-md text-sm font-medium transition-colors">
                        Sign in with Google
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </header>
          <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
