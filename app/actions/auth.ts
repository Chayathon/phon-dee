"use server";

import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { clearSessionUser, setSessionUser } from "@/lib/session";
import type { Role } from "@/app/generated/prisma/client";

export type SessionUser = {
    id: string;
    name: string | null;
    picture: string | null;
    role: Role;
};

export type LoginResult =
    | { ok: true; user: SessionUser }
    | { ok: false; error: string };

const INVALID_TOKEN = "Invalid LINE access token";

type LineProfile = {
    userId: string;
    displayName: string;
    pictureUrl?: string;
};

// A LIFF ID is "<channelId>-<suffix>", so the LINE Login channel ID is its prefix.
function getChannelId() {
    const channelId = process.env.NEXT_PUBLIC_LIFF_ID?.split("-")[0];
    if (!channelId) throw new Error("NEXT_PUBLIC_LIFF_ID is not set");
    return channelId;
}

async function verifyLineToken(accessToken: string): Promise<boolean> {
    const res = await fetch(
        `https://api.line.me/oauth2/v2.1/verify?access_token=${encodeURIComponent(accessToken)}`,
        { cache: "no-store" },
    );

    if (!res.ok) return false;
    const info = (await res.json()) as {
        client_id: string;
        expires_in: number;
    };

    return info.client_id === getChannelId() && info.expires_in > 0;
}

export async function loginWithLine(accessToken: string): Promise<LoginResult> {
    try {
        if (!(await verifyLineToken(accessToken)))
            return { ok: false, error: INVALID_TOKEN };

        const res = await fetch("https://api.line.me/v2/profile", {
            headers: { Authorization: `Bearer ${accessToken}` },
            cache: "no-store",
        });

        if (!res.ok) return { ok: false, error: INVALID_TOKEN };
        const profile = (await res.json()) as LineProfile;

        const user = await prisma.user.upsert({
            where: { id: profile.userId },
            create: {
                id: profile.userId,
                name: profile.displayName,
                picture: profile.pictureUrl ?? null,
            },
            update: {
                name: profile.displayName,
                picture: profile.pictureUrl ?? null,
            },
        });

        const sessionUser: SessionUser = {
            id: user.id,
            name: user.name,
            picture: user.picture,
            role: user.role,
        };

        await setSessionUser(sessionUser);
        return { ok: true, user: sessionUser };
    } catch (e) {
        console.error("LINE login failed", e);
        return { ok: false, error: "Login failed" };
    }
}

export async function logout() {
    await clearSessionUser();
    redirect("/");
}
