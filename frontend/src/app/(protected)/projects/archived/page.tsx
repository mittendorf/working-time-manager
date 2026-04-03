import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { fetchFromAPI } from "@/lib/api";
import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";

export const dynamic = 'force-dynamic';

export default async function ArchivedProjectsPage() {
    const session = await auth();
    if (!session) redirect("/login");

    let projects = [];
    try {
        const allProjects = await fetchFromAPI("/api/projects", { cache: "no-store" });
        projects = allProjects.filter((p: any) => p.status === "archived");
    } catch (e) {
        console.error(e);
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center border-b pb-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Archived Projects</h1>
                    <p className="text-sm text-gray-500 mt-1">View previously archived projects.</p>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
                <ul className="divide-y divide-gray-200">
                    {projects.map((p: any) => (
                        <li key={p.id} className="p-6 hover:bg-gray-50 flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-3">
                                    <Link href={`/projects/${p.id}`} className="hover:underline text-gray-700">
                                        {p.code}
                                    </Link>
                                    <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-800">
                                        {p.status}
                                    </span>
                                </h3>
                                <p className="text-sm text-gray-500 mt-1">Assigned on: {p.assignment_date}</p>
                            </div>
                            <div className="flex space-x-3">
                                <Link
                                    href={`/projects/${p.id}/logs`}
                                    className="text-gray-600 hover:text-gray-800 text-sm font-medium bg-gray-100 px-3 py-1.5 rounded-md"
                                >
                                    View Logs
                                </Link>
                                <Link
                                    href={`/projects/${p.id}/budgets`}
                                    className="text-gray-600 hover:text-gray-800 text-sm font-medium bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-md transition-colors"
                                >
                                    View Budgets
                                </Link>
                                <DeleteButton endpoint={`/api/projects/${p.id}`} itemType="プロジェクト" />
                            </div>
                        </li>
                    ))}
                    {projects.length === 0 && (
                        <li className="p-6 text-center text-gray-500">
                            No archived projects found.
                        </li>
                    )}
                </ul>
            </div>
        </div>
    );
}
