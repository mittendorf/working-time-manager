"use client"
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteButton({ endpoint, itemType, onDelete }: { endpoint: string, itemType: string, onDelete?: () => void }) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleDelete = async () => {
        if (!confirm(`本当にこの${itemType}を削除してよろしいですか？（この操作は取り消せません）`)) return;
        setLoading(true);
        try {
            const res = await fetch(endpoint, { method: "DELETE" });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                alert(data.detail || `Failed to delete ${itemType}`);
            } else {
                if (onDelete) {
                    onDelete();
                } else {
                    router.refresh();
                }
            }
        } catch (e: any) {
            alert(e.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleDelete}
            disabled={loading}
            className="text-red-600 hover:text-red-800 text-sm font-medium bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-md transition-colors disabled:opacity-50"
        >
            {loading ? "Deleting..." : "Delete"}
        </button>
    );
}
