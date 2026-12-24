"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    GoogleAuthProvider,
    onAuthStateChanged,
    signInWithPopup,
    signOut,
    User,
} from "firebase/auth";
import {
    collection,
    doc,
    getDoc,
    getDocs,
    serverTimestamp,
    setDoc,
    Timestamp,
} from "firebase/firestore";
import { FirebaseError } from "firebase/app";
import { getFirebase, isFirebaseConfigured } from "@/lib/firebase";
import { useLanguage } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";

// UI-only hint for showing the upload form; real enforcement lives in firestore.rules.
const OWNER_EMAIL = "otisjester@gmail.com";
const COLLECTION = "private_pages";

type PageMeta = { id: string; title: string; updatedAt: Date | null };
type Status = "init" | "signedOut" | "loading" | "ready" | "denied" | "error";

function readHashId(): string {
    if (typeof window === "undefined") return "";
    return decodeURIComponent(window.location.hash.replace(/^#/, ""));
}

export default function PrivatePage() {
    const { t } = useLanguage();
    const p = t.private;
    const configured = isFirebaseConfigured();

    const [user, setUser] = useState<User | null>(null);
    const [status, setStatus] = useState<Status>(configured ? "init" : "error");
    const [errorText, setErrorText] = useState<string>(configured ? "" : p.notConfigured);
    const [pages, setPages] = useState<PageMeta[]>([]);
    const [activeId, setActiveId] = useState<string>("");
    const [activeHtml, setActiveHtml] = useState<string>("");

    const handleError = useCallback((e: unknown) => {
        if (e instanceof FirebaseError && e.code === "permission-denied") {
            setStatus("denied");
            return;
        }
        setErrorText(e instanceof Error ? e.message : String(e));
        setStatus("error");
    }, []);

    const loadList = useCallback(async () => {
        setStatus("loading");
        try {
            const { db } = getFirebase();
            const snap = await getDocs(collection(db, COLLECTION));
            const list = snap.docs.map((d) => {
                const data = d.data();
                const ts = data.updatedAt as Timestamp | undefined;
                return { id: d.id, title: String(data.title ?? d.id), updatedAt: ts ? ts.toDate() : null };
            });
            list.sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
            setPages(list);
            setStatus("ready");
        } catch (e) {
            handleError(e);
        }
    }, [handleError]);

    const openPage = useCallback(
        async (id: string) => {
            if (!id) {
                setActiveId("");
                setActiveHtml("");
                return;
            }
            try {
                const { db } = getFirebase();
                const snap = await getDoc(doc(db, COLLECTION, id));
                if (!snap.exists()) {
                    setActiveId("");
                    setActiveHtml("");
                    return;
                }
                setActiveId(id);
                setActiveHtml(String(snap.data().html ?? ""));
            } catch (e) {
                handleError(e);
            }
        },
        [handleError]
    );

    useEffect(() => {
        if (!configured) return;
        const { auth } = getFirebase();
        return onAuthStateChanged(auth, (u) => {
            setUser(u);
            if (!u) {
                setStatus("signedOut");
                setPages([]);
                setActiveId("");
                setActiveHtml("");
                return;
            }
            void loadList().then(() => openPage(readHashId()));
        });
    }, [configured, loadList, openPage]);

    useEffect(() => {
        const onHash = () => {
            if (user) void openPage(readHashId());
        };
        window.addEventListener("hashchange", onHash);
        return () => window.removeEventListener("hashchange", onHash);
    }, [user, openPage]);

    const doSignIn = async () => {
        try {
            const { auth } = getFirebase();
            await signInWithPopup(auth, new GoogleAuthProvider());
        } catch (e) {
            handleError(e);
        }
    };

    const doSignOut = async () => {
        const { auth } = getFirebase();
        await signOut(auth);
        history.replaceState(null, "", window.location.pathname);
    };

    const openInNewTab = () => {
        const url = URL.createObjectURL(new Blob([activeHtml], { type: "text/html" }));
        window.open(url, "_blank", "noopener");
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
    };

    // Full-screen viewer
    if (activeId && activeHtml) {
        return (
            <div className="fixed inset-0 flex flex-col bg-background text-foreground font-mono">
                <div className="flex items-center gap-4 px-4 py-2 border-b border-foreground/20 text-sm">
                    <a href="#" className="underline">← {p.back}</a>
                    <span className="opacity-60 truncate flex-1">{pages.find((x) => x.id === activeId)?.title ?? activeId}</span>
                    <button onClick={openInNewTab} className="underline">{p.open}</button>
                </div>
                <iframe
                    title={activeId}
                    srcDoc={activeHtml}
                    sandbox="allow-scripts allow-forms allow-popups"
                    className="flex-1 w-full bg-white"
                />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground bg-hex-pattern p-4 md:p-12 font-mono flex flex-col items-center">
            <div className="w-full max-w-2xl flex justify-between items-center mb-8">
                <Link href="/" className="underline opacity-70">ULSOME</Link>
                <LanguageSwitcher />
            </div>

            <main className="w-full max-w-2xl space-y-6">
                <h1 className="text-2xl font-bold">{p.title}</h1>
                <p className="opacity-70">{p.desc}</p>

                {status === "init" || status === "loading" ? <p>{p.loading}</p> : null}

                {status === "signedOut" ? (
                    <button onClick={doSignIn} className="border border-foreground/40 px-4 py-2 hover:bg-foreground/10">
                        {p.signIn}
                    </button>
                ) : null}

                {status === "error" ? <p className="text-red-500 break-all">{errorText}</p> : null}

                {user ? (
                    <div className="flex items-center gap-4 text-sm opacity-80">
                        <span className="truncate">{user.email}</span>
                        <button onClick={doSignOut} className="underline">{p.signOut}</button>
                    </div>
                ) : null}

                {status === "denied" ? <p className="text-red-500">{p.denied}</p> : null}

                {status === "ready" ? (
                    pages.length === 0 ? (
                        <p className="opacity-60">{p.empty}</p>
                    ) : (
                        <ul className="space-y-2">
                            {pages.map((x) => (
                                <li key={x.id} className="border border-foreground/20 px-4 py-3 hover:bg-foreground/5">
                                    <a href={`#${encodeURIComponent(x.id)}`} className="flex justify-between gap-4">
                                        <span>{x.title}</span>
                                        <span className="opacity-50 text-sm shrink-0">
                                            {x.updatedAt ? x.updatedAt.toLocaleDateString() : ""}
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )
                ) : null}

                {status === "ready" && user?.email?.toLowerCase() === OWNER_EMAIL ? (
                    <UploadForm onDone={loadList} onError={handleError} />
                ) : null}
            </main>
        </div>
    );
}

function UploadForm({ onDone, onError }: { onDone: () => void; onError: (e: unknown) => void }) {
    const { t } = useLanguage();
    const p = t.private;
    const [id, setId] = useState("");
    const [title, setTitle] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file || !id.trim()) return;
        setBusy(true);
        setDone(false);
        try {
            const html = await file.text();
            const { db } = getFirebase();
            await setDoc(doc(db, COLLECTION, id.trim()), {
                title: title.trim() || id.trim(),
                html,
                updatedAt: serverTimestamp(),
            });
            setDone(true);
            onDone();
        } catch (err) {
            onError(err);
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} className="border border-dashed border-foreground/30 p-4 space-y-3 text-sm">
            <div className="font-bold">{p.upload}</div>
            <label className="block">
                {p.uploadId}
                <input value={id} onChange={(e) => setId(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""))}
                    className="block w-full mt-1 bg-transparent border border-foreground/30 px-2 py-1" required />
            </label>
            <label className="block">
                {p.uploadTitle}
                <input value={title} onChange={(e) => setTitle(e.target.value)}
                    className="block w-full mt-1 bg-transparent border border-foreground/30 px-2 py-1" />
            </label>
            <label className="block">
                {p.uploadFile}
                <input type="file" accept=".html,text/html" onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="block w-full mt-1" required />
            </label>
            <button type="submit" disabled={busy} className="border border-foreground/40 px-4 py-1 hover:bg-foreground/10 disabled:opacity-40">
                {busy ? "…" : p.upload}
            </button>
            {done ? <span className="ml-3 opacity-70">{p.uploadDone}</span> : null}
        </form>
    );
}
