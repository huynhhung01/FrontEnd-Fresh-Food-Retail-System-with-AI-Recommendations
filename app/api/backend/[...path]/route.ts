import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_BASE = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "").replace(/\/$/, "");
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

type JsonLike = Record<string, unknown>;

function extractData(raw: unknown) {
    if (raw && typeof raw === "object" && "data" in raw) {
        return (raw as JsonLike).data;
    }
    return raw;
}

function normalizeRole(value: unknown) {
    const role = String(value || "customer").toLowerCase();
    if (role === "admin") return "admin";
    if (role === "employee" || role === "staff") return "employee";
    return "customer";
}

function isJsonContentType(contentType: string | null) {
    return Boolean(contentType && contentType.toLowerCase().includes("application/json"));
}

function isMultipartContentType(contentType: string | null) {
    return Boolean(contentType && contentType.toLowerCase().includes("multipart/form-data"));
}

function isAuthPublicPath(path: string) {
    return [
        "/auth/Login",
        "/auth/Register",
        "/auth/request-password-reset",
        "/auth/reset-password",
        "/auth/request-verify-user-register-otp",
        "/auth/verify-user-register-otp",
        "/auth/refresh-token",
    ].includes(path);
}

function parseBody(text: string) {
    if (!text) return null;
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

function appendUserToPayload(payload: unknown, user: JsonLike) {
    if (!payload || typeof payload !== "object") {
        return {
            access_token: "",
            refresh_token: "",
            user,
        };
    }

    const payloadObject = payload as JsonLike;

    if (payloadObject.data && typeof payloadObject.data === "object") {
        const dataObject = payloadObject.data as JsonLike;
        return {
            ...payloadObject,
            data: {
                ...dataObject,
                user,
            },
        };
    }

    return {
        ...payloadObject,
        user,
    };
}

async function refreshAccessToken(refreshToken: string) {
    const response = await fetch(`${BACKEND_API_BASE}/auth/refresh-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
    });

    if (!response.ok) {
        return null;
    }

    const text = await response.text();
    const payload = parseBody(text);
    const data = extractData(payload) as JsonLike;
    const access = String(data?.access_token ?? data?.accessToken ?? "");
    const refresh = String(data?.refresh_token ?? data?.refreshToken ?? refreshToken);

    if (!access) {
        return null;
    }

    return { access, refresh };
}

function setAuthCookies(response: NextResponse, accessToken: string, refreshToken: string, role = "customer") {
    const secure = process.env.NODE_ENV === "production";
    response.cookies.set("access_token", accessToken, {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
    });

    response.cookies.set("refresh_token", refreshToken, {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
    });

    response.cookies.set("auth_role", role, {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
    });
}

function clearAuthCookies(response: NextResponse) {
    const secure = process.env.NODE_ENV === "production";
    for (const name of ["access_token", "refresh_token", "auth_role"]) {
        response.cookies.set(name, "", {
            httpOnly: true,
            secure,
            sameSite: "lax",
            path: "/",
            maxAge: 0,
        });
    }
}

async function forwardRequest(request: NextRequest, params: { path: string[] }) {
    if (!BACKEND_API_BASE) {
        return NextResponse.json(
            { success: false, message: "Missing NEXT_PUBLIC_BACKEND_API_URL" },
            { status: 500 }
        );
    }

    const cookieStore = await cookies();
    const segments = params.path || [];
    const backendPath = `/${segments.join("/")}`;
    const backendUrl = `${BACKEND_API_BASE}${backendPath}${request.nextUrl.search}`;

    const requestHeaders = new Headers();
    const contentType = request.headers.get("content-type");
    if (contentType && !isMultipartContentType(contentType)) {
        requestHeaders.set("Content-Type", contentType);
    }

    let accessToken = cookieStore.get("access_token")?.value || "";
    if (accessToken && !isAuthPublicPath(backendPath)) {
        requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    }

    let body: BodyInit | undefined;
    if (request.method !== "GET" && request.method !== "HEAD") {
        if (isMultipartContentType(contentType)) {
            body = await request.formData();
        } else {
            const rawBody = await request.text();
            body = rawBody || undefined;
        }
    }

    let backendResponse = await fetch(backendUrl, {
        method: request.method,
        headers: requestHeaders,
        body,
        cache: "no-store",
    });

    let refreshedTokens: { access: string; refresh: string } | null = null;
    if (backendResponse.status === 401 && !isAuthPublicPath(backendPath)) {
        const refreshToken = cookieStore.get("refresh_token")?.value || "";
        if (refreshToken) {
            refreshedTokens = await refreshAccessToken(refreshToken);
            if (refreshedTokens) {
                accessToken = refreshedTokens.access;
                requestHeaders.set("Authorization", `Bearer ${accessToken}`);
                backendResponse = await fetch(backendUrl, {
                    method: request.method,
                    headers: requestHeaders,
                    body,
                    cache: "no-store",
                });
            }
        }
    }

    const backendText = await backendResponse.text();
    const parsedPayload = parseBody(backendText);

    if (backendPath === "/auth/Login" && backendResponse.ok && parsedPayload && typeof parsedPayload === "object") {
        const data = extractData(parsedPayload) as JsonLike;
        const access = String(data?.access_token ?? data?.accessToken ?? "");
        const refresh = String(data?.refresh_token ?? data?.refreshToken ?? "");

        if (access && refresh) {
            const userFromPayload = data.user;
            const accountFromPayload = data.account;
            let user: JsonLike | null =
                userFromPayload && typeof userFromPayload === "object"
                    ? (userFromPayload as JsonLike)
                    : accountFromPayload && typeof accountFromPayload === "object"
                        ? (accountFromPayload as JsonLike)
                        : null;

            if (!user || !user.email || !user.role) {
                try {
                    const profileResponse = await fetch(`${BACKEND_API_BASE}/auth/Profile`, {
                        method: "GET",
                        headers: { Authorization: `Bearer ${access}` },
                        cache: "no-store",
                    });

                    if (profileResponse.ok) {
                        const profilePayload = parseBody(await profileResponse.text());
                        const profileData = extractData(profilePayload) as JsonLike;
                        const profileUser = profileData.user;
                        const profileEntry = profileData.profile;
                        user =
                            profileUser && typeof profileUser === "object"
                                ? (profileUser as JsonLike)
                                : profileEntry && typeof profileEntry === "object"
                                    ? (profileEntry as JsonLike)
                                    : profileData;
                    }
                } catch {
                    // Keep login payload user if profile lookup fails.
                }
            }

            const normalizedUser = {
                id: String(user?.id ?? user?.userId ?? user?.user_id ?? ""),
                name: String(user?.fullName ?? user?.name ?? ""),
                email: String(user?.email ?? ""),
                role: normalizeRole(user?.role),
                avatar: user?.avatar ?? user?.urlImage ?? user?.image,
            };

            const normalizedPayload = appendUserToPayload(parsedPayload, normalizedUser);
            const response = NextResponse.json(normalizedPayload, { status: backendResponse.status });
            setAuthCookies(response, access, refresh, normalizedUser.role);
            return response;
        }
    }

    const response = isJsonContentType(backendResponse.headers.get("content-type")) || typeof parsedPayload === "object"
        ? NextResponse.json(parsedPayload, { status: backendResponse.status })
        : new NextResponse(typeof parsedPayload === "string" ? parsedPayload : backendText, {
            status: backendResponse.status,
            headers: { "content-type": backendResponse.headers.get("content-type") || "text/plain" },
        });

    if (refreshedTokens) {
        setAuthCookies(response, refreshedTokens.access, refreshedTokens.refresh, cookieStore.get("auth_role")?.value || "customer");
    }

    if (backendResponse.status === 401 && !refreshedTokens) {
        clearAuthCookies(response);
    }

    return response;
}

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
    const params = await context.params;
    return forwardRequest(request, params);
}

export async function POST(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
    const params = await context.params;
    return forwardRequest(request, params);
}

export async function PUT(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
    const params = await context.params;
    return forwardRequest(request, params);
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
    const params = await context.params;
    return forwardRequest(request, params);
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
    const params = await context.params;
    return forwardRequest(request, params);
}
