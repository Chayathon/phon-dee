import { ExternalLink } from "lucide-react";
import { LoanAvatar } from "@/components/loan-avatar";
import { thaiDate } from "@/lib/date";
import { baht } from "@/lib/format";

export type ProductInfoProps = {
    name: string;
    url: string | null;
    imageUrl: string | null;
    price: number;
    purchaseDate: string;
};

export function ProductInfo({
    name,
    url,
    imageUrl,
    price,
    purchaseDate,
}: ProductInfoProps) {
    return (
        <div className="flex items-center gap-3 rounded-2xl border p-3">
            <LoanAvatar name={name} imageUrl={imageUrl} className="size-14" />
            <div className="grid min-w-0 flex-1 gap-0.5">
                <p className="truncate font-medium">{name}</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                    ราคา {baht(price)}
                    {purchaseDate && ` · ซื้อ ${thaiDate(purchaseDate)}`}
                </p>
                {url && (
                    <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-primary underline-offset-2 hover:underline"
                    >
                        <ExternalLink className="size-3" />
                        ดูสินค้า
                    </a>
                )}
            </div>
        </div>
    );
}
