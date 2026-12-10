import { thaiDate } from "@/lib/date";
import { baht } from "@/lib/format";
import {
    flexMessage,
    type FlexBox,
    type FlexComponent,
    type LineFlexMessage,
} from "@/lib/line-flex";
import type { DueStatus } from "@/app/actions/debtors/debtor.due";

export type ReminderItem = {
    loanName: string;
    productName: string | null;
    borrowed: number;
    installmentNo: number;
    installmentCount: number;
    amount: number;
    dueIso: string;
    status: DueStatus | null;
};

type Tone = {
    color: string;
    tint: string;
    label: string;
};

const TONES: Record<DueStatus | "UPCOMING", Tone> = {
    OVERDUE: { color: "#D93036", tint: "#FDECEC", label: "เลยกำหนด" },
    TODAY: { color: "#B86E00", tint: "#FFF4E0", label: "ครบกำหนดวันนี้" },
    UPCOMING: { color: "#05A04A", tint: "#E7F8EE", label: "รอชำระ" },
};

const INK = "#111111";
const MUTED = "#6B6B6B";
const FAINT = "#9A9A9A";
const SURFACE = "#F6F6F6";
const PRIMARY = "#171717";

const SEVERITY: DueStatus[] = ["OVERDUE", "TODAY"];

const MAX_ROWS = 10;

const liffId = process.env.NEXT_PUBLIC_LIFF_ID;
const liffUrl = liffId ? `https://liff.line.me/${liffId}` : null;

const toneOf = (status: DueStatus | null) => TONES[status ?? "UPCOMING"];

function pill(text: string, tone: Tone): FlexBox {
    return {
        type: "box",
        layout: "horizontal",
        flex: 0,
        backgroundColor: tone.tint,
        cornerRadius: "999px",
        paddingTop: "4px",
        paddingBottom: "4px",
        paddingStart: "10px",
        paddingEnd: "10px",
        contents: [
            {
                type: "text",
                text,
                size: "xxs",
                weight: "bold",
                color: tone.color,
                flex: 0,
            },
        ],
    };
}

function itemRow(item: ReminderItem): FlexBox {
    const tone = toneOf(item.status);
    return {
        type: "box",
        layout: "horizontal",
        backgroundColor: SURFACE,
        cornerRadius: "12px",
        paddingAll: "12px",
        spacing: "md",
        contents: [
            // Status stripe.
            {
                type: "box",
                layout: "vertical",
                width: "4px",
                cornerRadius: "2px",
                backgroundColor: tone.color,
                contents: [],
            },
            {
                type: "box",
                layout: "vertical",
                flex: 1,
                spacing: "xs",
                contents: [
                    {
                        type: "text",
                        text: item.productName ?? `${baht(item.borrowed)}`,
                        size: "sm",
                        weight: "bold",
                        color: INK,
                        wrap: true,
                        maxLines: 2,
                    },
                    {
                        type: "text",
                        text: [
                            item.productName
                                ? `ราคา ${baht(item.borrowed)}`
                                : item.loanName,
                            `งวด ${item.installmentNo}/${item.installmentCount}`,
                        ].join(" · "),
                        size: "xxs",
                        color: MUTED,
                        wrap: true,
                    },
                ],
            },
            {
                type: "box",
                layout: "vertical",
                flex: 0,
                spacing: "xs",
                justifyContent: "center",
                contents: [
                    {
                        type: "text",
                        text: baht(item.amount),
                        size: "md",
                        weight: "bold",
                        color: INK,
                        align: "end",
                    },
                    {
                        type: "text",
                        text: thaiDate(item.dueIso),
                        size: "xxs",
                        weight: item.status ? "bold" : "regular",
                        color: item.status ? tone.color : MUTED,
                        align: "end",
                    },
                ],
            },
        ],
    };
}

export function summaryMessage(input: {
    userName: string | null;
    items: ReminderItem[];
    total: number;
}): LineFlexMessage {
    const { items, total } = input;
    const worst = SEVERITY.find((s) => items.some((i) => i.status === s));
    const tone = toneOf(worst ?? null);
    const overdue = items.filter((i) => i.status === "OVERDUE").length;
    const dueToday = items.filter((i) => i.status === "TODAY").length;
    const shown = items.slice(0, MAX_ROWS);
    const hidden = items.length - shown.length;
    const nextDue = worst ? null : items[0]?.dueIso;

    const pills: FlexBox[] = [
        overdue > 0 && pill(`เลยกำหนด ${overdue} งวด`, TONES.OVERDUE),
        dueToday > 0 && pill(`ครบกำหนดวันนี้ ${dueToday} งวด`, TONES.TODAY),
        overdue + dueToday === 0 && pill(TONES.UPCOMING.label, TONES.UPCOMING),
    ].filter((p): p is FlexBox => Boolean(p));

    const note =
        worst === "OVERDUE"
            ? "มีงวดที่เลยกำหนดแล้ว\nกรุณาชำระโดยเร็วที่สุด"
            : worst === "TODAY"
              ? "มีงวดที่ครบกำหนดวันนี้\nกรุณาชำระภายในวันนี้"
              : "กรุณาชำระภายในวันที่ครบกำหนด";

    const rows: FlexComponent[] = shown.map(itemRow);
    if (hidden > 0) {
        rows.push({
            type: "text",
            text: `และอีก ${hidden} รายการ`,
            size: "xs",
            color: FAINT,
            align: "center",
        });
    }

    return flexMessage(
        // Alt text is used in notifications and when the message cannot be displayed.
        `แจ้งยอดชำระ ${baht(total)} (${items.length} รายการ)`,
        {
            type: "bubble",
            size: "mega",
            header: {
                type: "box",
                layout: "vertical",
                paddingAll: "20px",
                paddingBottom: "0px",
                contents: [
                    // Greeting and title.
                    {
                        type: "text",
                        text: "แจ้งยอดชำระค่างวด",
                        size: "xs",
                        weight: "bold",
                        color: tone.color,
                    },
                    {
                        type: "text",
                        text: input.userName
                            ? `คุณ ${input.userName}`
                            : "สวัสดี",
                        size: "sm",
                        color: MUTED,
                        margin: "sm",
                        wrap: true,
                    },
                ],
            },
            body: {
                type: "box",
                layout: "vertical",
                paddingAll: "20px",
                contents: [
                    // Hero: what to pay, and by when.
                    {
                        type: "text",
                        text: "ยอดที่ต้องชำระ",
                        size: "xs",
                        color: FAINT,
                    },
                    {
                        type: "text",
                        text: baht(total),
                        size: "3xl",
                        weight: "bold",
                        color: INK,
                        margin: "xs",
                        adjustMode: "shrink-to-fit",
                    },
                    ...(nextDue
                        ? [
                              {
                                  type: "text",
                                  text: `ครบกำหนด ${thaiDate(nextDue)}`,
                                  size: "xs",
                                  color: MUTED,
                                  margin: "xs",
                              } as const,
                          ]
                        : []),
                    // Pills for status summary.
                    {
                        type: "box",
                        layout: "vertical",
                        spacing: "sm",
                        margin: "md",
                        contents: pills.map((p) => ({
                            type: "box",
                            layout: "horizontal",
                            contents: [p, { type: "filler" }],
                        })),
                    },
                    { type: "separator", margin: "xl", color: "#EBEBEB" },
                    // List of items.
                    {
                        type: "text",
                        text: `รายการค่างวด (${items.length})`,
                        size: "xs",
                        weight: "bold",
                        color: MUTED,
                        margin: "xl",
                    },
                    {
                        type: "box",
                        layout: "vertical",
                        spacing: "sm",
                        margin: "md",
                        contents: rows,
                    },
                ],
            },
            footer: {
                type: "box",
                layout: "vertical",
                paddingAll: "20px",
                paddingTop: "0px",
                contents: [
                    {
                        type: "box",
                        layout: "vertical",
                        backgroundColor: tone.tint,
                        cornerRadius: "12px",
                        paddingAll: "12px",
                        contents: [
                            // Note about the next due date.
                            {
                                type: "text",
                                text: note,
                                size: "xs",
                                weight: "bold",
                                color: tone.color,
                                wrap: true,
                                align: "center",
                            },
                        ],
                    },
                    // Button to view details in the app.
                    ...(liffUrl
                        ? [
                              {
                                  type: "button",
                                  style: "primary",
                                  color: PRIMARY,
                                  height: "sm",
                                  margin: "md",
                                  action: {
                                      type: "uri",
                                      label: "ดูรายละเอียด",
                                      uri: liffUrl,
                                  },
                              } as const,
                          ]
                        : []),
                ],
            },
        },
    );
}
