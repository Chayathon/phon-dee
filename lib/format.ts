export const baht = (n: number) =>
    `฿${n.toLocaleString("th-TH", { maximumFractionDigits: 2 })}`;

export const percent = (part: number, whole: number) =>
    whole > 0 ? Math.round((part / whole) * 100) : 0;

const compact = new Intl.NumberFormat("th-TH", {
    notation: "compact",
    maximumFractionDigits: 1,
});

export const bahtCompact = (n: number) => `฿${compact.format(n)}`;
