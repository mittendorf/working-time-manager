import { auth } from "@/auth";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.INTERNAL_API_URL || "http://backend:8000";
const API_SHARED_KEY = process.env.API_SHARED_KEY || "default_secret_key";

async function proxy(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
    // BFF Security: verify session before proxying to backend
    const session = await auth();
    if (!session) {
        return NextResponse.json({ detail: "Unauthorized" }, { status: 401 });
    }

    const resolvedParams = await params;
    const path = resolvedParams.path.join("/");
    const url = `${BACKEND_URL}/api/${path}${request.nextUrl.search}`;

    try {
        const fetchOptions: RequestInit = {
            method: request.method,
            headers: {
                "Content-Type": request.headers.get("Content-Type") || "application/json",
                "x-api-key": API_SHARED_KEY,
            },
        };

        if (request.method !== "GET" && request.method !== "HEAD") {
            const body = await request.text();
            if (body) {
                fetchOptions.body = body;
            }
        }

        const backendResponse = await fetch(url, fetchOptions);
        const data = await backendResponse.text();

        return new NextResponse(data, {
            status: backendResponse.status,
            statusText: backendResponse.statusText,
            headers: {
                "Content-Type": backendResponse.headers.get("Content-Type") || "application/json",
            },
        });
    } catch (error) {
        console.error("BFF Proxy Error:", error);
        return NextResponse.json({ detail: "Internal Server Error" }, { status: 500 });
    }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
