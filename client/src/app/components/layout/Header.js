"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";

export default function Header({ showBackArrow, showSettings }) {
    const router = useRouter();

    function handleBack() {
        router.back();
    }

    function handleSettings() {
        router.push("/settings");
    }

    return (
        <header className="flex items-center justify-between px-4 bg-background text-foreground shadow-md">
            <div className="w-24 flex justify-center">
                {showBackArrow && (
                    <button
                        onClick={handleBack}
                        aria-label="Go back"
                        className="p-1 rounded hover:bg-foreground/10 transition text-2xl"
                    >
                        ←
                    </button>
                )}
            </div>
            <div className="flex items-center gap-2">
                <Image
                    src="/logo.png"
                    alt="Heatmappr logo"
                    width={80}
                    height={80}
                    priority
                />
                <h1 className="text-4xl font-bold tracking-tight">Heatmappr</h1>
            </div>
            <div className="w-24 flex justify-center">
                {showSettings && (
                    <button
                        type="button"
                        onClick={handleSettings}
                        className="flex items-center gap-1 text-sm px-2 py-1 rounded hover:bg-foreground/10 transition"
                    >
                        <span aria-hidden="true">⚙️</span>
                        <span>Settings</span>
                    </button>
                )}
            </div>
        </header>
    );
}
