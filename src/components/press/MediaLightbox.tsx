"use client";

import { useEffect } from "react";

export interface LightboxItem {
    src: string;
    downloadHref: string;
    downloadName?: string;
    caption: string;
    meta?: string;
}

interface MediaLightboxProps {
    items: LightboxItem[];
    index: number | null;
    onClose: () => void;
    onChangeIndex: (next: number) => void;
    labels: {
        close: string;
        prev: string;
        next: string;
        download: string;
    };
}

export default function MediaLightbox({
    items,
    index,
    onClose,
    onChangeIndex,
    labels,
}: MediaLightboxProps) {
    const isOpen = index !== null && items.length > 0 && index >= 0 && index < items.length;
    const count = items.length;

    useEffect(() => {
        if (!isOpen || index === null) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                onClose();
            } else if (e.key === "ArrowLeft" && count > 1) {
                onChangeIndex((index - 1 + count) % count);
            } else if (e.key === "ArrowRight" && count > 1) {
                onChangeIndex((index + 1) % count);
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [isOpen, index, count, onClose, onChangeIndex]);

    if (!isOpen || index === null) return null;

    const current = items[index];
    const goPrev = () => onChangeIndex((index - 1 + count) % count);
    const goNext = () => onChangeIndex((index + 1) % count);

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={current.caption}
            className="fixed inset-0 z-50 flex flex-col bg-black/92 backdrop-blur-sm"
            onClick={onClose}
        >
            {/* Top bar */}
            <div
                className="flex items-center justify-between gap-4 px-4 sm:px-6 py-4 border-b border-white/10"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-white/60 shrink-0">
                        {index + 1} / {count}
                    </span>
                    <span className="text-sm text-white/90 truncate">{current.caption}</span>
                    {current.meta && (
                        <span className="hidden sm:inline font-mono text-xs text-white/45 shrink-0">
                            {current.meta}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <a
                        href={current.downloadHref}
                        download={current.downloadName}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/60 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-black transition-colors"
                    >
                        ↓ {labels.download}
                    </a>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={labels.close}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 text-white/80 hover:border-white/50 hover:text-white transition-colors cursor-pointer"
                    >
                        ✕
                    </button>
                </div>
            </div>

            {/* Image area */}
            <div className="relative flex-1 flex items-center justify-center p-4 sm:p-8 min-h-0">
                {count > 1 && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            goPrev();
                        }}
                        aria-label={labels.prev}
                        className="absolute left-2 sm:left-5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-xl text-white/85 hover:border-primary hover:text-primary transition-colors cursor-pointer"
                    >
                        ‹
                    </button>
                )}

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={current.src}
                    alt={current.caption}
                    className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                />

                {count > 1 && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            goNext();
                        }}
                        aria-label={labels.next}
                        className="absolute right-2 sm:right-5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-xl text-white/85 hover:border-primary hover:text-primary transition-colors cursor-pointer"
                    >
                        ›
                    </button>
                )}
            </div>
        </div>
    );
}
