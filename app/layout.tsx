import type { Metadata } from "next";
import { Kanit } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toast";

const kanit = Kanit({
    variable: "--font-kanit",
    subsets: ["latin", "thai"],
    weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
    title: "Phon Dee",
    description:
        "Phon Dee is a debt management app for individuals. It helps you keep track of your debtors, loans, and payments.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" className={`${kanit.variable} h-full antialiased`}>
            <body className="min-h-full flex flex-col">
                <TooltipProvider>{children}</TooltipProvider>
                <Toaster />
            </body>
        </html>
    );
}
