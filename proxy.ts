import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/jwt";

export async function proxy(request: NextRequest) {
    const user = await verifySession(
        request.cookies.get(SESSION_COOKIE)?.value,
    );

    if (!user) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    if (
        request.nextUrl.pathname.startsWith("/manage") &&
        user.role !== "ADMIN"
    ) {
        return NextResponse.redirect(new URL("/home", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/home/:path*", "/manage/:path*"],
};
