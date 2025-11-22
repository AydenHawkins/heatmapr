"use client";

import { usePathname } from "next/navigation";
import { Toaster } from "react-hot-toast";
import Header from "./Header";
import Footer from "./Footer";

export default function LayoutClient({ children }) {
    const pathname = usePathname();

    const isAuthPage = ["/login", "/register"].includes(pathname);
    const showBackArrow = !["/", "/heatmap", "/prac"].includes(pathname);
    const showSettings = pathname !== "/settings";

    return (
        <div className="min-h-screen flex flex-col">
            {!isAuthPage && (
                <Header
                    showBackArrow={showBackArrow}
                    showSettings={showSettings}
                />
            )}

            <main className="flex-1">{children}</main>

            {!isAuthPage && <Footer />}

            <Toaster position="bottom-center" />
        </div>
    );
}