"use client"

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import DeleteButton from "@/components/DeleteButton";

export const dynamic = 'force-dynamic';

export default function ProjectLogsPage() {
    const params = useParams();
    const projectId = params.id as string;
    const router = useRouter();

    const [project, setProject] = useState<any>(null);
    const [logs, setLogs] = useState<any[]>([]);

    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [hours, setHours] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            try {
                const [projectRes, logsRes] = await Promise.all([
                    fetch(`/api/projects/${projectId}`),
                    fetch(`/api/projects/${projectId}/logs`)
                ]);

                if (projectRes.ok && logsRes.ok) {
                    setProject(await projectRes.json());
                    const logsData = await logsRes.json();
                    setLogs(logsData.sort((a: any, b: any) => b.date.localeCompare(a.date)));
                } else {
                    setError("Failed to load project data");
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

        if (!hours || isNaN(Number(hours))) {
            setError("Please enter valid hours.");
            return;
        }

        try {
            const res = await fetch(`/api/projects/${projectId}/logs`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ date, worked_hours: Number(hours) })
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.detail || "Failed to save log");
            }

            const newLog = await res.json();
            setSuccess("Log saved successfully!");

            // Update local state by either adding new or replacing existing for that date
            setLogs((prev) => {
                const filtered = prev.filter(l => l.date !== newLog.date);
                return [...filtered, newLog].sort((a, b) => b.date.localeCompare(a.date));
            });
            setHours("");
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
                    <p className="text-sm">This project is archived and read-only. You cannot add or delete logs.</p>
                </div>
            )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {project.status === 'active' && (
            <div className="md:col-span-1">
                <div className="bg-white p-6 rounded-xl shadow border border-gray-100">
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Log Hours</h2>
                    <p className="text-sm text-gray-500 pb-4 border-b mb-4">
                        Project: <strong className="text-gray-800">{project.code}</strong><br />
                        Assigned: {project.assignment_date}
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && <div className="text-red-600 bg-red-50 p-2 text-sm rounded">{error}</div>}
                        {success && <div className="text-green-600 bg-green-50 p-2 text-sm rounded">{success}</div>}

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                            <input
                                type="date"
                                required
                                value={date}
                                min={project.assignment_date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Hours Worked</label>
                            <input
                                type="number"
                                step="0.1"
                                min="0"
                                required
                                value={hours}
                                onChange={(e) => setHours(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="e.g. 8.5"
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full bg-blue-600 text-white font-medium py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
                        >
                            Save Log
                        </button>
                    </form>
                </div>
            </div>
            )}

            <div className={`md:col-span-${project.status === 'active' ? '2' : '3'}`}>
                <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
                    <div className="p-4 border-b bg-gray-50">
                        <h3 className="font-semibold text-gray-800">Recent Logs</h3>
                    </div>
                    {logs.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">No logs recorded yet.</div>
                    ) : (
                        <ul className="divide-y divide-gray-200">
                            {logs.map(log => (
                                <li key={log.id} className="p-4 flex justify-between items-center hover:bg-gray-50">
                                    <span className="font-medium text-gray-800">{log.date}</span>
                                    <div className="flex items-center gap-4">
                                        <span className="text-blue-600 font-bold">{log.worked_hours} h</span>
                                        {project.status === 'active' && (
                                            <DeleteButton
                                                endpoint={`/api/projects/${projectId}/logs/${log.id}`}
                                                itemType={`ログ（${log.date}）`}
                                                onDelete={() => {
                                                    setLogs(prev => prev.filter(item => item.id !== log.id));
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
