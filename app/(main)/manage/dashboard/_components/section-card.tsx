import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Dashboard panel: a titled card with an optional link or note on the right. */
export function SectionCard({
    title,
    description,
    aside,
    href,
    linkLabel,
    className,
    children,
}: {
    title: string;
    description?: ReactNode;
    aside?: ReactNode;
    href?: string;
    linkLabel?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <Card className={cn("gap-0 rounded-3xl p-0", className)}>
            <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
                <div className="grid min-w-0 flex-1 gap-0.5">
                    <h2 className="text-base font-semibold">{title}</h2>
                    {description && (
                        <p className="text-xs text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {aside}
                {href && linkLabel && (
                    <Link
                        href={href}
                        className="-mr-1.5 flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                        {linkLabel}
                        <ChevronRight className="size-4" />
                    </Link>
                )}
            </div>
            {children}
        </Card>
    );
}

/** Empty panel body: an icon, a line saying what's missing, and what to do. */
export function SectionEmpty({
    icon,
    title,
    children,
}: {
    icon: ReactNode;
    title: string;
    children?: ReactNode;
}) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 pt-2 pb-8 text-center">
            {icon}
            <p className="font-semibold">{title}</p>
            {children && (
                <p className="max-w-xs text-sm text-muted-foreground">
                    {children}
                </p>
            )}
        </div>
    );
}
