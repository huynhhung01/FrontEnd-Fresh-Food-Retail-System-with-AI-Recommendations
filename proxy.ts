import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export function proxy(request: NextRequest) {
    const accessToken = request.cookies.get("access_token")?.value;
    const role = (request.cookies.get("auth_role")?.value || "").toLowerCase();
    const isAdminRole = role.includes("admin") || role.includes("employee") || role.includes("staff");
    const pathname = request.nextUrl.pathname;

    const isAuthPage = pathname === "/login" || pathname === "/register" || pathname === "/forgot-password" || pathname === "/verify-otp";
    const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
    const isCustomerRoute = pathname === "/profile" || pathname.startsWith("/profile/") || pathname === "/cart" || pathname.startsWith("/cart/");

    if (!accessToken && (isAdminRoute || isCustomerRoute)) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", request.nextUrl.pathname);
        return NextResponse.redirect(loginUrl);
    }

    if (accessToken && isAuthPage) {
        const redirectUrl = new URL(isAdminRole ? "/admin" : "/", request.url);
        return NextResponse.redirect(redirectUrl);
    }

    if (accessToken && isAdminRoute && !isAdminRole) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    if (accessToken && isCustomerRoute && isAdminRole) {
        return NextResponse.redirect(new URL("/admin", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/admin/:path*", "/profile/:path*", "/cart/:path*", "/login", "/register", "/forgot-password", "/verify-otp"],
};