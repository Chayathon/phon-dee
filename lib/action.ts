export type ActionResult = { ok: true } | { ok: false; error: string };

export const FORBIDDEN: ActionResult = { ok: false, error: "Forbidden" };

const GENERIC_ERROR = "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";

export class ActionError extends Error {
    name = "ActionError";
}

export function errorMessage(e: unknown): string {
    if (e instanceof ActionError) return e.message;
    console.error(e);
    return GENERIC_ERROR;
}

export const fail = (e: unknown): ActionResult => ({
    ok: false,
    error: errorMessage(e),
});
