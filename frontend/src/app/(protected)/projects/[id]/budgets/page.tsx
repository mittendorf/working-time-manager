"use client"

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import DeleteButton from "@/components/DeleteButton";

export const dynamic = 'force-dynamic';

export default function ProjectBudgetsPage() {
    const params = useParams();
    const projectId = params.id as string;
    const router = useRouter();

    const [project, setProject] = useState<any>(null);
    const [budgets, setBudgets] = useState<any[]>([]);

    const [yearMonth, setYearMonth] = useState(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    });
    const [targetHours, setTargetHours] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            try {
                const [projectRes, budgetsRes] = await Promise.all([
                    fetch(`/api/projects/${projectId}`),
                    fetch(`/api/projects/${projectId}/budgets`)
                ]);

                if (projectRes.ok && budgetsRes.ok) {
                    setProject(await projectRes.json());
                    setBudgets(await budgetsRes.json());
                } else {
                    setError("Failed to load project or budget data.");
                }
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [projectId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (!targetHours || isNaN(Number(targetHours))) {
            setError("Please enter valid target hours.");
            return;
        }
        if (!/^\d{4}-\d{2}$/.test(yearMonth)) {
            setError("Invalid year-month format. Use YYYY-MM.");
            return;
        }

        try {
            const res = await fetch(`/api/projects/${projectId}/budgets/${yearMonth}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ target_hours: Number(targetHours) })
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.detail || "Failed to save budget");
            }

            const updatedBudget = await res.json();
            setSuccess("Budget saved successfully!");

            setBudgets((prev) => {
                const filtered = prev.filter(b => b.year_month !== updatedBudget.year_month);
                return [...filtered, updatedBudget].sort((a, b) => a.year_month.localeCompare(b.year_month));
            });
            setTargetHours("");
        } catch (err: any) {
            setError(err.message);
        }
    };

    if (loading) return <div className="p-8 text-gray-500">Loading...</div>;
    if (!project) return <div className="p-8 text-red-500">Project not found</div>;

    return (
        <div className="space-y-6">
            {project.status === 'archived' && (
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 text-yellow-800">
                    <p className="font-bold">Archived Project</p>
                    <p className="text-sm">This project is archived and read-only. You cannot add or delete budgets.</p>
                </div>
            )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {project.status === 'active' && (
            <div className="md:col-span-1">
                <div className="bg-white p-6 rounded-xl shadow border border-gray-100">
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Set Monthly Budget</h2>
                    <p className="text-sm text-gray-500 pb-4 border-b mb-4">
                        Project: <strong className="text-gray-800">{project.code}</strong>
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && <div className="text-red-600 bg-red-50 p-2 text-sm rounded">{error}</div>}
                        {success && <div className="text-green-600 bg-green-50 p-2 text-sm rounded">{success}</div>}

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Month (YYYY-MM)</label>
                            <input
                                type="month"
                                required
                                value={yearMonth}
                                onChange={(e) => setYearMonth(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Target Hours</label>
                            <input
                                type="number"
                                step="0.5"
                                min="0"
                                required
                                value={targetHours}
                                onChange={(e) => setTargetHours(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="e.g. 160"
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full bg-blue-600 text-white font-medium py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
                        >
                            Save Budget
                        </button>
                    </form>
                </div>
            </div>
            )}

            <div className={`md:col-span-${project.status === 'active' ? '2' : '3'}`}>
                <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
                    <div className="p-4 border-b bg-gray-50">
                        <h3 className="font-semibold text-gray-800">Monthly Targets</h3>
                    </div>
                    {budgets.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">No budgets set.</div>
                    ) : (
                        <ul className="divide-y divide-gray-200">
                            {budgets.map(b => (
                                <li key={b.year_month} className="p-4 flex justify-between items-center hover:bg-gray-50">
                                    <span className="font-medium text-gray-800">{b.year_month}</span>
                                    <div className="flex items-center gap-4">
                                        <span className="text-blue-600 font-bold">{b.target_hours.toFixed(1)} h</span>
                                        {project.status === 'active' && (
                                            <DeleteButton
                                                endpoint={`/api/projects/${projectId}/budgets/${b.year_month}`}
                                                itemType={`予算（${b.year_month}）`}
                                                onDelete={() => {
                                                    setBudgets(prev => prev.filter(item => item.year_month !== b.year_month));
                                                }}
                                            />
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
        </div>
    );
}
