# TikTok Vibe Replicator (Vercel Edition)

A Next.js application that repurposes TikTok content using AI.
Built with Next.js 14, TailwindCSS, Gemini Vision, and Veo 3.1.

## 🚀 Deployment Instructions

### 1. Upload to GitHub
1.  Create a **New Repository** on GitHub (e.g., `tiktok-repurposer`).
2.  Upload all the files in this folder to that repository.
    *(You can do this via Drag & Drop on the website or using Git)*.

### 2. Connect to Vercel
1.  Go to [Vercel.com](https://vercel.com) and log in.
2.  Click **"Add New..."** -> **"Project"**.
3.  Select your GitHub repository (`tiktok-repurposer`) and click **Import**.

### 3. Configure Environment Variables (Crucial!)
In the Vercel "Configure Project" screen, look for **Environment Variables** and add the following three secret keys:

| Name | Value |
|------|-------|
| `APIFY_TOKEN` | *Your Apify API Token* |
| `GEMINI_KEY` | *Your Google Gemini API Key* |
| `KIE_TOKEN` | *Your Kie.ai / Veo Token* |

*(These keys are kept secret on the server and will never be seen by users of your site).*

### 4. Deploy
Click **Deploy**.
Vercel will install everything (Node.js dependencies) and build the site. 
Within about 1-2 minutes, you will get a live URL (e.g., `https://tiktok-repurposer.vercel.app`) that you can share with anyone!

---

## 💻 Local Development (Optional)
If you have Node.js installed locally:
1.  Open terminal in this folder.
2.  Run `npm install`.
3.  Create a `.env.local` file with the keys above.
4.  Run `npm run dev`.
5.  Open `http://localhost:3000`.
