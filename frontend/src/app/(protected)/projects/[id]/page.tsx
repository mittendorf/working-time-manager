"use client"

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

export const dynamic = 'force-dynamic';

export default function ProjectVariancePage() {
    const params = useParams();
    const projectId = params.id as string;
    const router = useRouter();

    const [project, setProject] = useState<any>(null);
    const [variance, setVariance] = useState<any>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            try {
                const [projectRes, varianceRes] = await Promise.all([
                    fetch(`/api/projects/${projectId}`),
                    fetch(`/api/projects/${projectId}/variance`)
                ]);

                if (projectRes.ok && varianceRes.ok) {
                    setProject(await projectRes.json());
                    setVariance(await varianceRes.json());
                } else {
                    setError("Failed to load project details.");
                }
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [projectId]);

    const handleArchive = async () => {
        if (!confirm("Are you sure you want to archive this project? It will become read-only.")) return;
        try {
            const res = await fetch(`/api/projects/${projectId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: "archived" })
            });
            if (res.ok) {
                setProject({ ...project, status: "archived" });
            } else {
                alert("Failed to archive project");
            }
        } catch (err) {
            console.error(err);
        }
    };

    const formatDiff = (diff: number) => {
        if (Math.abs(diff) < 0.01) return { text: "不足無し", color: "text-gray-500", bg: "bg-gray-100" };
        if (diff > 0) return { text: `${diff.toFixed(1)}h 超過`, color: "text-red-700", bg: "bg-red-100" };
        return { text: `${Math.abs(diff).toFixed(1)}h 不足`, color: "text-blue-700", bg: "bg-blue-100" };
    };

    if (loading) return <div className="p-8 text-gray-500">Loading...</div>;
    if (!project || !variance) return <div className="p-8 text-red-500">{error || "Project not found"}</div>;

    const totalStatus = formatDiff(variance.total.diff);

    return (
        <div className="space-y-6">
            {project.status === 'archived' && (
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 text-yellow-800">
                    <p className="font-bold">Archived Project</p>
                    <p className="text-sm">This project is archived and read-only. You cannot log hours or modify budgets.</p>
                </div>
            )}
            <div className="flex items-center justify-between border-b pb-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                        {project.code}
                        <span className="px-2 py-0.5 text-xs rounded-full bg-blue-50 text-blue-700 font-medium">
                            Status Report
                        </span>
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Assigned: {project.assignment_date}
                    </p>
                </div>
                <div className="flex space-x-3 items-center">
                    {project.status === 'active' && (
                        <button
                            onClick={handleArchive}
                            className="bg-red-50 text-red-600 hover:bg-red-100 text-sm font-medium border border-red-200 px-4 py-2 rounded-md shadow-sm transition-colors"
                        >
                            Archive Project
                        </button>
                    )}
                    <Link
                        href={`/projects/${projectId}/logs`}
                        className="text-gray-600 hover:text-gray-900 text-sm font-medium bg-white border border-gray-300 px-4 py-2 rounded-md shadow-sm transition-colors"
                    >
                        Log Hours
                    </Link>
                    <Link
                        href={`/projects/${projectId}/budgets`}
                        className="text-gray-600 hover:text-gray-900 text-sm font-medium bg-white border border-gray-300 px-4 py-2 rounded-md shadow-sm transition-colors"
                    >
                        Budgets
                    </Link>
                </div>
            </div>

            {/* ① トータル時間との過不足 */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">① トータル予算との過不足（残余枠）</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                    <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">Total Target Budget</p>
                        <p className="text-2xl font-bold text-gray-800">{variance.total.target_hours.toFixed(1)}<span className="text-base font-medium text-gray-500 ml-1">h</span></p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500 mb-1">Total Worked Hours</p>
                        <p className="text-2xl font-bold text-gray-800">{variance.total.worked_hours.toFixed(1)}<span className="text-base font-medium text-gray-500 ml-1">h</span></p>
                    </div>
                    <div className={`p-4 rounded-lg flex flex-col justify-center items-center ${totalStatus.bg}`}>
                        <p className="text-sm text-gray-700 mb-1 font-medium">Variance Status</p>
                        <p className={`text-2xl font-bold ${totalStatus.color}`}>
                            {totalStatus.text}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* ② 各月単体での過不足 */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-4 border-b bg-gray-50">
                        <h2 className="font-semibold text-gray-800">② 各月単体の過不足</h2>
                    </div>
                    {variance.monthly.length === 0 ? (
                        <div className="p-6 text-center text-gray-500">データがありません</div>
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {variance.monthly.map((m: any) => {
                                const st = formatDiff(m.diff);
                                return (
                                    <li key={m.year_month} className="p-4 hover:bg-gray-50 flex justify-between items-center transition-colors">
                                        <div>
                                            <p className="font-medium text-gray-800">{m.year_month}</p>
                                            <p className="text-xs text-gray-500">
                                                Target: {m.target_hours.toFixed(1)}h / Worked: {m.worked_hours.toFixed(1)}h
                                            </p>
                                        </div>
                                        <div className={`px-3 py-1 rounded-md text-sm font-bold ${st.bg} ${st.color}`}>
                                            {st.text}
                                        </div>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </div>

                {/* ③ 各月のバジェット累計値との過不足 */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-4 border-b bg-gray-50">
                        <h2 className="font-semibold text-gray-800">③ 累計バジェット消化状況（古い月から割当）</h2>
                    </div>
                    {variance.cumulative.length === 0 ? (
                        <div className="p-6 text-center text-gray-500">データがありません</div>
                    ) : (
                        <ul className="divide-y divide-gray-100">
                            {variance.cumulative.map((c: any) => {
                                const st = formatDiff(c.diff);
                                return (
                                    <li key={c.year_month} className="p-4 hover:bg-gray-50 flex justify-between items-center transition-colors">
                                        <div>
                                            <p className="font-bold text-gray-800">{c.year_month} <span className="text-sm font-normal text-gray-500 ml-1">末時点</span></p>
                                            <p className="text-xs text-gray-500 mt-1 space-y-0.5">
                                                <span>累計枠: {c.target_hours.toFixed(1)}h</span><br />
                                                <span>消化済: {c.worked_hours.toFixed(1)}h</span>
                                            </p>
                                        </div>
                                        <div className={`px-3 py-1 rounded-md text-sm font-bold ${st.bg} ${st.color}`}>
                                            {st.text}
                                        </div>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </div>
            </div>

            <div className="text-sm text-gray-500 bg-blue-50/50 p-4 rounded-lg border border-blue-100">
                <p><strong>💡 累計バジェット消化の計算ルール（③）</strong></p>
                <p className="mt-1">プロジェクトに計上された全稼働時間を、古い月の目標時間（バジェット）から順番に埋めていく方式で計算しています。これにより、「古い月の枠を順調に使い切れているか」「未来の月の枠まで食い込んでいないか」を直感的に把握できます。</p>
            </div>
        </div>
    );
}
