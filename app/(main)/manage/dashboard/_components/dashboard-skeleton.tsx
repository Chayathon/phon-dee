import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
    return (
        <div className="flex flex-col gap-4">
            {/* Portfolio hero + this month's dues per person. */}
            <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <Skeleton className="h-72 rounded-3xl lg:h-auto" />
                <Skeleton className="h-96 rounded-3xl" />
            </div>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-32 rounded-3xl" />
                ))}
            </div>

            {/* Cash-flow chart + contract status. */}
            <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Skeleton className="h-96 rounded-3xl" />
                <Skeleton className="h-96 rounded-3xl" />
            </div>

            {/* Who pays what, per month. */}
            <Skeleton className="h-96 rounded-3xl" />

            {/* Loan products + recent payments. */}
            <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Skeleton className="h-80 rounded-3xl" />
                <Skeleton className="h-80 rounded-3xl" />
            </div>
        </div>
    );
}
