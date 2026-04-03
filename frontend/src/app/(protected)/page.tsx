import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { fetchFromAPI } from "@/lib/api";
import Link from "next/link";

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  let data = null;
  let error = null;
  try {
    data = await fetchFromAPI("/api/dashboard/summary", { cache: 'no-store' });
  } catch (e: any) {
    error = e.message;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold leading-tight text-gray-900">Dashboard</h1>
        <p className="mt-2 text-sm text-gray-600">Overview of project statuses and monthly hours.</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative">
          Failed to load dashboard data: {error}
        </div>
      )}

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* Monthly Subtotals */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Monthly Performance (All Projects)</h2>
            {data.monthly.length === 0 ? (
              <p className="text-gray-500 text-sm">No data available.</p>
            ) : (
              <div className="space-y-4">
                {data.monthly.map((m: any) => (
                  <div key={m.year_month} className="borderb pb-4 last:border-0 last:pb-0">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium text-gray-700">{m.year_month}</span>
                      <span className={`text-sm font-semibold ${m.deficit_hours > 0 ? 'text-red-500' : 'text-green-500'}`}>
                        {m.deficit_hours > 0 ? `${m.deficit_hours.toFixed(1)}h shortfall` : `${Math.abs(m.deficit_hours).toFixed(1)}h surplus`}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                      <div
                        className={`h-2.5 rounded-full ${m.deficit_hours > 0 ? 'bg-orange-400' : 'bg-green-500'}`}
                        style={{ width: `${Math.min(100, (m.total_worked_hours / (m.total_target_hours || 1)) * 100)}%` }}>
                      </div>
                    </div>
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>{m.total_worked_hours.toFixed(1)}h worked</span>
                      <span>{m.total_target_hours.toFixed(1)}h target</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Project Subtotals */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">By Project</h2>
            {data.projects.length === 0 ? (
              <p className="text-gray-500 text-sm">No projects found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Project</th>
                      <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Target</th>
                      <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Worked</th>
                      <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Diff</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.projects.map((p: any) => (
                      <tr key={p.project_id}>
                        <td className="px-3 py-3 whitespace-nowrap text-sm font-medium">
                          <Link href={`/projects/${p.project_id}`} className="text-blue-600 hover:text-blue-800 hover:underline">
                            {p.project_code}
                          </Link>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-sm text-right text-gray-500">{p.total_target_hours.toFixed(1)}h</td>
                        <td className="px-3 py-3 whitespace-nowrap text-sm text-right text-gray-500">{p.total_worked_hours.toFixed(1)}h</td>
                        <td className={`px-3 py-3 whitespace-nowrap text-sm text-right font-semibold ${p.deficit_hours > 0 ? 'text-red-500' : 'text-green-500'}`}>
                          {p.deficit_hours > 0 ? `-${p.deficit_hours.toFixed(1)}h` : `+${Math.abs(p.deficit_hours).toFixed(1)}h`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
}
