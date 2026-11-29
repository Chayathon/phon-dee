import Image from "next/image";
import { cn } from "@/lib/utils";

export function NavBrand({ className }: { className?: string }) {
    return (
        <div className={cn("flex items-center gap-2", className)}>
            <Image
                src="/phondee-mark.svg"
                alt=""
                width={32}
                height={32}
                className="size-8 shrink-0"
            />
            <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate font-semibold">PhonDee</span>
                <span className="truncate text-xs text-muted-foreground">
                    ผ่อนดี
                </span>
            </div>
        </div>
    );
}
