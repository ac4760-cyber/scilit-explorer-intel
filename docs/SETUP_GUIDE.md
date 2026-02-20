# SciLit Explorer - Complete Setup Guide

This guide covers everything from running locally to deploying on Vercel.

---

## Step 1: Get Your API Keys

### Groq API Key (Required for AI features)

1. Go to https://console.groq.com
2. Sign up for a free account (Google/GitHub login works)
3. Go to **API Keys** in the left sidebar
4. Click **Create API Key**
5. Copy the key (starts with `gsk_`)
6. Keep this safe - you'll need it in the app

### Semantic Scholar API Key (Optional but recommended)

1. Go to https://www.semanticscholar.org/product/api
2. Click **Request API Key**
3. Fill out the form (use your college email, mention research project)
4. You'll get the key via email within a few hours
5. This increases your rate limits from 100 to 1000 requests/minute

### PubMed and arXiv

No API key needed. These are public APIs.

---

## Step 2: Run Locally in VS Code

### Option A: Simple (Just open the file)

1. Open VS Code
2. File > Open Folder > select the `scientific-literature-explorer` folder
3. Right-click on `index.html` > click **Open with Live Server**
   (If you don't have Live Server extension, install it: search "Live Server" by Ritwick Dey in Extensions)
4. The app opens at `http://127.0.0.1:5500`
5. Go to **Settings** in the sidebar
6. Paste your Groq API key
7. Click **Save Settings**

### Option B: Using Python (if you have Python installed)

```bash
cd scientific-literature-explorer
python -m http.server 8080
```

Open `http://localhost:8080` in your browser.

### Option C: Using Node.js (if you have Node installed)

```bash
cd scientific-literature-explorer
npx serve .
```

Open the URL shown in terminal.

---

## Step 3: Push to Git Repository

### First time setup

```bash
# Navigate to your project folder
cd scientific-literature-explorer

# Initialize git
git init

# Create .gitignore to keep API keys safe
echo "# Don't commit API keys" > .gitignore
echo ".env" >> .gitignore
echo ".DS_Store" >> .gitignore
echo "node_modules/" >> .gitignore

# Add all files
git add .

# First commit
git commit -m "Initial commit: SciLit Explorer research platform"
```

### Connect to GitHub

1. Go to https://github.com and log in
2. Click the **+** icon > **New repository**
3. Name it `scientific-literature-explorer`
4. Keep it **Public** (or Private if you prefer)
5. Do NOT initialize with README (we already have one)
6. Click **Create repository**
7. Run these commands:

```bash
git remote add origin https://github.com/YOUR_USERNAME/scientific-literature-explorer.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

### Future updates

```bash
git add .
git commit -m "Description of what you changed"
git push
```

---

## Step 4: Deploy to Vercel (API Key Stays Hidden)

This is the important part. Your Groq API key will be stored as an **environment variable on Vercel's servers** — it never appears in your code or GitHub repository. Anyone visiting your site gets AI features powered by your key, but nobody can see or steal the key.

### How It Works

```
User's Browser  →  Your Vercel App (/api/groq)  →  Groq API
                       ↑
               Your API key lives HERE
            (Vercel Environment Variable)
            Never in code. Never on GitHub.
```

### Deployment Steps

1. **Push your code to GitHub first** (Step 3 above)

2. **Go to Vercel**: https://vercel.com → Sign in with GitHub

3. **Import your repo**: Click **Add New** → **Project** → Select `scientific-literature-explorer`

4. **Add your API key as environment variable**:
   - Before clicking Deploy, expand **Environment Variables**
   - Add:
     - **Name**: `GROQ_API_KEY`
     - **Value**: `gsk_your_actual_key_here`
   - Click **Add**

5. **Click Deploy** → Wait 30-60 seconds → Your app is live!

6. **Test it**: Open your Vercel URL → Search for papers → Click View Details → AI analysis should work without entering any key in Settings

### Adding Semantic Scholar Key (Optional)

If you have a Semantic Scholar API key, you can add it the same way:
- Go to Vercel Dashboard → Your Project → Settings → Environment Variables
- Add: Name = `SEMANTIC_SCHOLAR_KEY`, Value = your key
- Redeploy

### Verify It's Working

1. Open your deployed app (e.g., `https://scilit-explorer.vercel.app`)
2. Go to **Settings** — it should say **"Vercel Proxy Mode"**
3. The API status in the sidebar should show **"API: Connected"**
4. Search for any paper → Click View Details → AI analysis generates without any key input

### What If Someone Looks at Your GitHub?

They'll see:
- `api/groq.js` — the proxy function that reads `process.env.GROQ_API_KEY`
- **No actual key anywhere in the code**
- The `.gitignore` excludes `.env` files
- The key only exists in Vercel's encrypted environment variable storage

### Running Locally After This Change

When running locally (not on Vercel), the app detects it's not on Vercel and falls back to asking for the key in Settings. So both modes work:

| Where | How AI Key Works |
|-------|-----------------|
| **Vercel** | Auto-loaded from server environment variable |
| **Local (VS Code / Live Server)** | Enter key in Settings page |

---

## Step 5: Using the Platform

### Paper Search
1. Type any research topic in the search bar
2. Use filters to narrow by source, year, or sort order
3. Click **View Details** on any paper for AI analysis
4. Click **Save** to bookmark papers for later

### Citation Network
1. Go to Citation Network tab
2. Enter a paper title or topic
3. Click **Build Graph**
4. Drag nodes to rearrange, scroll to zoom
5. Hover over nodes for paper details

### Research Trends
1. Go to Research Trends tab
2. Enter a research field (e.g., "transformer neural networks")
3. Click **Analyze Trends**
4. Review publication timeline, top authors, venues, and AI analysis

### Q&A Chat
1. Go to Research Q&A tab
2. Ask questions about papers you've searched
3. The AI has context about your saved and recently viewed papers
4. Multi-turn conversation supported

### Comparative Analysis
1. Go to Comparative Analysis tab
2. Enter paper titles (one per line) or click **Compare Saved Papers**
3. Run analysis for methodology comparison and gap identification

### Annotations
1. Save some papers first
2. Go to Annotations tab
3. Select a paper from the left panel
4. Add notes, highlights, questions, or critiques

### Author Impact
1. Go to Author Impact tab
2. Search for a researcher's name
3. View metrics, top papers, and AI-generated impact analysis

---

## Troubleshooting

### "API: Not Connected" in sidebar
→ Go to Settings and enter your Groq API key

### arXiv search returns no results
→ arXiv API can be slow. Try simpler queries or wait a few seconds and retry.

### "Rate limit exceeded" error
→ Semantic Scholar has rate limits. Add an API key in Settings to increase limits.
→ For Groq, free tier allows 30 requests/minute. Wait a minute and try again.

### Citation graph not showing
→ Make sure you search for a specific paper title, not a broad topic
→ The graph needs Semantic Scholar to find the paper first

### Chat not responding
→ Check your Groq API key is correct
→ Make sure you haven't exceeded rate limits

---

## File Descriptions

| File | Purpose |
|------|---------|
| `index.html` | Main HTML structure, all views and layout |
| `css/main.css` | Global styles, layout grid, navigation, typography |
| `css/components.css` | Styles for cards, search, chat, forms, annotations |
| `css/dashboard.css` | Dashboard metrics, charts, comparison tables, modals |
| `js/config.js` | Centralized configuration, API URLs, key management |
| `js/storage.js` | localStorage wrapper for papers, annotations, history |
| `js/api.js` | All API calls: arXiv, PubMed, Semantic Scholar, Groq |
| `js/search.js` | Search UI, results rendering, paper modal, AI summary |
| `js/citation-graph.js` | Canvas-based force-directed graph, physics simulation |
| `js/trends.js` | Trend analysis with charts and AI insights |
| `js/analysis.js` | Comparative analysis and research gap identification |
| `js/qna.js` | Chat interface with context-aware AI responses |
| `js/annotations.js` | Annotation CRUD and paper-linked notes |
| `js/authors.js` | Author search and impact metrics |
| `js/app.js` | App initialization, navigation, settings management |
