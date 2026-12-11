import { ChevronRight } from "lucide-react";
import type { DebtorItem } from "@/app/actions/debtors/debtor.types";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type DebtorCardProps = {
    user: DebtorItem;
    overdue: number;
    dueToday: number;
    onView: (user: DebtorItem) => void;
};

export function DebtorCard({
    user,
    overdue,
    dueToday,
    onView,
}: DebtorCardProps) {
    const name = user.name ?? "ไม่ระบุชื่อ";

    return (
        <Card
            className={cn(
                "relative flex-row items-center gap-3 rounded-3xl p-4 transition-[background-color,box-shadow] has-[>button:first-child:hover]:bg-muted/40 has-[>button:first-child:hover]:shadow-md",
                overdue > 0 && "ring-destructive/40",
            )}
        >
            <button
                type="button"
                aria-label={`ดูรายละเอียดของ ${name}`}
                className="absolute inset-0 cursor-pointer rounded-3xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                onClick={() => onView(user)}
            />

            <UserAvatar
                name={user.name}
                picture={user.picture}
                className="size-11"
            />
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <p className="truncate font-semibold">{name}</p>
                    {user.role === "ADMIN" && (
                        <Badge variant="outline">ผู้ดูแล</Badge>
                    )}
                </div>
                <p className="truncate text-xs text-muted-foreground">
                    {user.activeDebts > 0
                        ? `กำลังผ่อน ${user.activeDebts} สัญญา`
                        : user.totalDebts > 0
                          ? "ผ่อนครบทุกสัญญาแล้ว"
                          : "ยังไม่มีสัญญา"}
                    {overdue > 0 && (
                        <span className="font-medium text-destructive">
                            {" "}
                            · ค้างชำระ {overdue}
                        </span>
                    )}
                    {dueToday > 0 && (
                        <span className="font-medium text-amber-600 dark:text-amber-400">
                            {" "}
                            · ชำระวันนี้ {dueToday}
                        </span>
                    )}
                </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
                <span
                    className={cn(
                        "flex size-8 items-center justify-center rounded-full text-sm font-bold tabular-nums",
                        user.activeDebts > 0
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground",
                    )}
                    aria-hidden
                >
                    {user.activeDebts}
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
            </div>
        </Card>
    );
}
