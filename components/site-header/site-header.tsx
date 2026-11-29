import { Suspense } from "react";
import { NavBrand } from "@/components/sidebar/nav-brand";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { getSessionUser } from "@/lib/session";
import { LogoutButton } from "./logout-button";
import { UserMenu } from "./user-menu";

export function SiteHeader() {
    return (
        <header className="fixed top-0 right-0 left-0 z-50 flex h-12 items-center gap-2 border-b bg-background/80 px-2 backdrop-blur transition-[left] duration-200 ease-linear lg:left-(--sidebar-width) peer-data-[state=collapsed]:lg:left-(--sidebar-width-icon)">
            <SidebarTrigger className="max-lg:hidden" />
            <NavBrand className="lg:hidden" />
            <div className="ml-auto max-lg:hidden">
                <LogoutButton />
            </div>
            <div className="ml-auto lg:hidden">
                <Suspense fallback={<UserMenu user={null} />}>
                    <CurrentUserMenu />
                </Suspense>
            </div>
        </header>
    );
}

async function CurrentUserMenu() {
    return <UserMenu user={await getSessionUser()} />;
}
