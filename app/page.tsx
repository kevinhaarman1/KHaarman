"use client";

import { useState } from "react";
import { Copy, Loader2, CheckCircle2, AlertCircle, Video, Download } from "lucide-react";

export default function Home() {
    const [url, setUrl] = useState("");
    const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [progressStep, setProgressStep] = useState(0);
    const [resultVideo, setResultVideo] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    const steps = [
        "Scraping Video (Apify)",
        "Analyzing Visuals (Gemini Vision)",
        "Generating Video (Veo 3.1)",
        "Finalizing..."
    ];

    const handleRepurpose = async () => {
        if (!url) return;
        setStatus("loading");
        setProgressStep(0);
        setErrorMsg("");
        setResultVideo("");

        try {
            // Simulate steps for UI feedback while the API works
            const res = await fetch("/api/repurpose", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url }),
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Unknown error");
            }

            const data = await res.json();
            const taskId = data.taskId;

            if (!taskId) throw new Error("No Task ID returned from server.");

            // Update UI to "Generating" state
            setProgressStep(3);

            // Polling Loop (Client Side)
            let videoUrl = null;
            let attempts = 0;
            // Poll for up to 3 mins (60 * 3s = 180s)
            while (!videoUrl && attempts < 60) {
                await new Promise(r => setTimeout(r, 3000));
                attempts++;

                const statusRes = await fetch(`/api/status?taskId=${taskId}`);
                if (statusRes.ok) {
                    const statusData = await statusRes.json();
                    if (statusData.msg === "success") {
                        videoUrl = statusData.data.response.resultUrls[0];
                    } else if (statusData.msg === "failed") {
                        throw new Error("Video generation failed: " + JSON.stringify(statusData));
                    }
                }
            }

            if (!videoUrl) throw new Error("Timeout waiting for video.");

            setResultVideo(videoUrl);
            setStatus("success");
            setProgressStep(4);

        } catch (e: any) {
            console.error(e);
            setStatus("error");
            setErrorMsg(e.message);
        }
    };

    return (
        <main className="flex min-h-screen flex-col items-center p-6 md:p-24 relative overflow-hidden">

            {/* Background blobs */}
            <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[100px] -z-10 animate-pulse-slow"></div>
            <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[100px] -z-10 animate-pulse-slow"></div>

            <header className="mb-16 text-center">
                <h1 className="text-5xl font-extrabold tracking-tight mb-4">
                    <span className="gradient-text">TikTok</span> Vibe Replicator
                </h1>
                <p className="text-slate-400 text-lg max-w-lg mx-auto">
                    Transform existing content into high-end cinematic video using Gemini Vision & Veo 3.1.
                </p>
            </header>

            <div className="w-full max-w-2xl glass p-8 rounded-3xl shadow-2xl">
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                    <div className="flex-1 relative">
                        <input
                            type="text"
                            placeholder="Paste TikTok URL here..."
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-6 py-4 text-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition text-white placeholder-slate-500"
                        />
                    </div>
                    <button
                        onClick={handleRepurpose}
                        disabled={status === "loading" || !url}
                        className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold px-8 py-4 rounded-xl shadow-lg transition transform hover:scale-105 active:scale-95 flex items-center gap-2 justify-center min-w-[160px]"
                    >
                        {status === "loading" ? <Loader2 className="animate-spin" /> : <Video />}
                        <span>Replicate</span>
                    </button>
                </div>

                {/* Status Area */}
                {status === "loading" && (
                    <div className="mt-8 space-y-4">
                        {steps.map((step, idx) => (
                            <div key={idx} className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-500 ${idx === progressStep ? "bg-slate-800 border border-slate-700 translate-x-2" : "opacity-40"}`}>
                                {idx < progressStep ? (
                                    <CheckCircle2 className="text-green-500" />
                                ) : idx === progressStep ? (
                                    <Loader2 className="animate-spin text-blue-500" />
                                ) : (
                                    <div className="w-6 h-6 rounded-full border border-slate-600"></div>
                                )}
                                <span className={`font-medium ${idx === progressStep ? "text-white" : "text-slate-400"}`}>{step}</span>
                            </div>
                        ))}
                    </div>
                )}

                {/* Error State */}
                {status === "error" && (
                    <div className="mt-6 p-4 bg-red-900/20 border border-red-500/50 rounded-xl flex items-center gap-3 text-red-200">
                        <AlertCircle />
                        <p>{errorMsg || "Something went wrong. Please check the URL or try again."}</p>
                    </div>
                )}

                {/* Success State */}
                {status === "success" && resultVideo && (
                    <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <div className="bg-slate-900/80 rounded-2xl overflow-hidden border border-slate-700/50 shadow-2xl">
                            <div className="p-4 border-b border-slate-800 flex justify-between items-center">
                                <h3 className="font-semibold text-green-400 flex items-center gap-2">
                                    <CheckCircle2 className="w-5 h-5" /> Generation Complete
                                </h3>
                                <a href={resultVideo} download target="_blank" className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded-lg transition flex items-center gap-1">
                                    <Download className="w-3 h-3" /> Save
                                </a>
                            </div>
                            <div className="relative aspect-[9/16] w-full max-w-[300px] mx-auto my-6 rounded-lg overflow-hidden border border-slate-800">
                                <video src={resultVideo} controls autoPlay loop className="w-full h-full object-cover" />
                            </div>
                        </div>
                    </div>
                )}

            </div>

            <footer className="mt-16 text-slate-600 text-sm">
                Powered by Vercel · Gemini · Veo
            </footer>
        </main>
    );
}
