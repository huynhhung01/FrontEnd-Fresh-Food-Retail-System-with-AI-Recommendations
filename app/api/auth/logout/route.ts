import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST() {
    const secure = process.env.NODE_ENV === "production";
    const cookieStore = await cookies();
    const response = NextResponse.json({ success: true, message: "Logged out" });

    for (const name of ["access_token", "refresh_token", "auth_role"]) {
        cookieStore.set(name, "", {
            httpOnly: true,
            secure,
            sameSite: "lax",
            path: "/",
            maxAge: 0,
        });

        response.cookies.set(name, "", {
            httpOnly: true,
            secure,
            sameSite: "lax",
            path: "/",
            maxAge: 0,
        });
    }

    return response;
}
