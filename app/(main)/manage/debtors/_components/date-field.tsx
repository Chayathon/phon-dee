"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { thaiDate, toDate, toIso } from "@/lib/date";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { FieldError } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

export function DateField({
    id,
    label,
    value,
    onChange,
    errors,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (iso: string) => void;
    errors?: string[];
}) {
    const [open, setOpen] = useState(false);

    return (
        <div className="grid gap-2">
            <Label id={`${id}-label`}>{label}</Label>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger
                    render={
                        <Button
                            type="button"
                            variant="outline"
                            className="justify-start font-normal"
                            aria-labelledby={`${id}-label ${id}-value`}
                            aria-invalid={!!errors}
                        />
                    }
                >
                    <CalendarDays />
                    <span
                        id={`${id}-value`}
                        className={value ? undefined : "text-muted-foreground"}
                    >
                        {value ? thaiDate(value) : "เลือกวันที่"}
                    </span>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                    <Calendar
                        mode="single"
                        timeZone="UTC"
                        selected={value ? toDate(value) : undefined}
                        onSelect={(d) => {
                            if (d) onChange(toIso(d));
                            setOpen(false);
                        }}
                    />
                </PopoverContent>
            </Popover>
            <FieldError errors={errors} />
        </div>
    );
}
