import { Skeleton } from "@/components/ui/skeleton";

export function DebtorsSkeleton() {
    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-20 rounded-3xl" />
            ))}
        </div>
    );
}
