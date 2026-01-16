import { NextResponse } from 'next/server';

// --- Types ---
type RequestBody = {
    url: string;
};

// --- Config (Environment Variables should be set in Vercel) ---
const APIFY_TOKEN = process.env.APIFY_TOKEN;
const GEMINI_KEY = process.env.GEMINI_KEY;
const KIE_TOKEN = process.env.KIE_TOKEN;

export async function POST(req: Request) {
    try {
        const { url }: RequestBody = await req.json();

        if (!url) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400 });
        }

        // Check Env Vars
        if (!APIFY_TOKEN || !GEMINI_KEY || !KIE_TOKEN) {
            console.error("Missing Environment Variables on Server");
            return NextResponse.json({ error: 'Server misconfiguration: Missing API Keys' }, { status: 500 });
        }

        // --- 1. Scrape Video (Apify) ---
        console.log(`[1/3] Scraping ${url}...`);
        const apifyUrl = `https://api.apify.com/v2/acts/clockworks~tiktok-video-scraper/run-sync-get-dataset-items?token=${APIFY_TOKEN}`;
        const apifyRes = await fetch(apifyUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                postURLs: [url],
                resultsPerPage: 1,
                shouldDownloadVideos: true
            }),
        });

        if (!apifyRes.ok) throw new Error(`Apify failed: ${apifyRes.statusText}`);
        const apifyData = await apifyRes.json();
        if (!apifyData || apifyData.length === 0) throw new Error("No video found");

        const videoData = apifyData[0];
        const coverUrl = videoData.videoMeta?.coverUrl || videoData.cover;

        // --- 2. Analyze (Gemini) ---
        console.log(`[2/3] Analyzing cover: ${coverUrl}`);
        let analysisPrompt = "";

        // Try to fetch image buffer for Gemini
        let base64Image = null;
        try {
            const imgRes = await fetch(coverUrl);
            const arrayBuffer = await imgRes.arrayBuffer();
            base64Image = Buffer.from(arrayBuffer).toString('base64');
        } catch (err) {
            console.warn("Could not download image for analysis, falling back to text prompt.");
        }

        const promptTemplate = "You are a video cinematography expert. Analyze this video style (lighting, color, vibe, composition) and create a detailed prompt for Veo 3.1. Output ONLY the prompt text, max 200 words.";
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`;

        const parts: any[] = [{ text: promptTemplate }];
        if (base64Image) {
            parts.push({ inline_data: { mime_type: "image/jpeg", data: base64Image } });
        }

        const geminiRes = await fetch(geminiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts }] })
        });

        const geminiData = await geminiRes.json();
        analysisPrompt = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!analysisPrompt) {
            // Fallback if Flash fails or returns empty
            analysisPrompt = "A cinematic, high quality 9:16 video with moody lighting.";
        }

        // --- 3. Generate (Kie.ai) ---
        console.log(`[3/3] Generating with prompt: ${analysisPrompt.substring(0, 50)}...`);
        const kieUrl = "https://api.kie.ai/api/v1/veo/generate";
        const kieRes = await fetch(kieUrl, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${KIE_TOKEN}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                prompt: analysisPrompt,
                model: "veo3_fast",
                aspectRatio: "9:16",
                generationType: "TEXT_2_VIDEO"
            })
        });

        if (!kieRes.ok) {
            const errText = await kieRes.text();
            throw new Error(`Kie.ai failed: ${errText}`);
        }

        const kieData = await kieRes.json();

        // Logs for debugging in Vercel
        console.log("Kie.ai Response:", JSON.stringify(kieData));

        if (!kieData?.data?.taskId) {
            throw new Error(`Kie.ai Error: Unexpected response format. ${JSON.stringify(kieData)}`);
        }

        const taskId = kieData.data.taskId;

        // Polling Logic
        let videoUrl = null;
        let attempts = 0;
        while (!videoUrl && attempts < 30) { // Max 60s
            await new Promise(r => setTimeout(r, 2000));
            attempts++;

            const pollRes = await fetch(`https://api.kie.ai/api/v1/veo/record-info?taskId=${taskId}`, {
                headers: { "Authorization": `Bearer ${KIE_TOKEN}` }
            });
            const pollData = await pollRes.json();

            if (pollData.msg === "success") {
                videoUrl = pollData.data.response.resultUrls[0];
            } else if (pollData.msg === "failed") {
                throw new Error("Generation failed status");
            }
        }

        if (!videoUrl) throw new Error("Timeout waiting for generation");

        return NextResponse.json({ videoUrl });

    } catch (error: any) {
        console.error("API Error:", error);
        return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
    }
}
