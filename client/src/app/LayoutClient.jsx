"use client";

import { usePathname } from "next/navigation";
import Header from "./components/Header";
import Footer from "./components/Footer";

export default function LayoutClient({ children }) {
    const pathname = usePathname();

    const isAuthPage = ["/login", "/register"].includes(pathname);
    const showBackArrow = !["/", "/heatmap", "/prac"].includes(pathname);
    const showSettings = pathname !== "/settings";
    console.log("pathname:", pathname);
    return (
        <div className="min-h-screen flex flex-col">
            {!isAuthPage && <Header showBackArrow={showBackArrow} showSettings={showSettings} />}
            <main className="flex-1">{children}</main>
            {!isAuthPage && <Footer />}
        </div>
    );
}