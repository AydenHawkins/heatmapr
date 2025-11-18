"use client";

export default function Footer() {
    const year = new Date().getFullYear();

    return (
        <footer className="flex items-center justify-center py-3 bg-background text-foreground shadow-sm">
            <span className="text-xs opacity-70">
                © {year} Heatmappr — Indoor Positioning System
            </span>
        </footer>
    );
}
