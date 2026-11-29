"use client";

import { LogOut } from "lucide-react";
import type { SessionUser } from "@/app/actions/auth";
import { NavUserInfo } from "@/components/sidebar/nav-user";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { useLogout } from "./logout-button";

// Mobile-only header menu: the current user as a dropdown trigger, with logout inside.
export function UserMenu({ user }: { user: SessionUser | null }) {
    const { pending, handleLogout } = useLogout();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                disabled={!user}
                className="flex max-w-56 items-center gap-2 rounded-lg p-1 pr-2 outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-accent"
            >
                <NavUserInfo user={user} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-40">
                <DropdownMenuItem
                    variant="destructive"
                    closeOnClick={false}
                    disabled={pending}
                    onClick={handleLogout}
                >
                    {pending ? <Spinner /> : <LogOut />}
                    ออกจากระบบ
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
