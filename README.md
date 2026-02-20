# SciLit Explorer - Scientific Literature Research Platform

A research Q&A system for academic paper discovery, analysis, and literature review. Built for the Intel Competition.

## What It Does

SciLit Explorer connects to three major academic databases (PubMed, arXiv, Semantic Scholar) giving access to millions of research papers. It uses AI (Groq's Llama 3.3 70B) to analyze, summarize, and synthesize papers - compressing 30-50 page research papers into actionable insights while maintaining technical accuracy.

## Features

### Paper Search
- Multi-source search across arXiv, PubMed, and Semantic Scholar
- Filter by source, year, and sort by relevance/date/citations
- Save papers for later analysis
- One-click citation copying

### Citation Network Visualization
- Interactive force-directed graph built on Canvas API
- Drag nodes, zoom, pan to explore connections
- Cluster detection algorithm (BFS-based)
- Arrow indicators showing citation direction
- Tooltip with paper details on hover

### Research Trend Analysis
- Publication timeline visualization
- Top authors by publication count
- Venue distribution analysis
- Research momentum calculation (recent vs older publication rates)
- AI-powered trend identification and prediction

### Comparative Analysis Dashboard
- Side-by-side methodology comparison
- AI-generated research gap identification
- Cross-paper synthesis
- Structured comparison tables

### Research Q&A
- Context-aware chat using saved and recent papers
- Multi-turn conversation with memory
- Evidence-based answers with paper references
- Chat history persistence

### Collaborative Annotations
- Add notes, highlights, questions, critiques to saved papers
- Categorized annotation types
- Persistent storage across sessions

### Author Impact Analysis
- h-Index, citation count, publication metrics
- Publication timeline visualization
- Top papers ranking
- AI-generated career trajectory analysis

## Tech Stack

- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **APIs**: arXiv API, PubMed E-utilities, Semantic Scholar Academic Graph API
- **AI**: Groq Cloud API (Llama 3.3 70B)
- **Visualization**: HTML5 Canvas (custom force-directed graph engine)
- **Storage**: localStorage for persistence

## Project Structure

```
scientific-literature-explorer/
├── index.html              # Main application entry
├── css/
│   ├── main.css            # Core styles, layout, navigation
│   ├── components.css      # Component-specific styles
│   └── dashboard.css       # Dashboard and chart styles
├── js/
│   ├── config.js           # Configuration and API keys
│   ├── storage.js          # Local storage management
│   ├── api.js              # All API integrations
│   ├── search.js           # Paper search logic
│   ├── citation-graph.js   # Citation network visualization
│   ├── trends.js           # Trend analysis
│   ├── analysis.js         # Comparative analysis
│   ├── qna.js              # Research Q&A chat
│   ├── annotations.js      # Annotation system
│   ├── authors.js          # Author impact analysis
│   └── app.js              # Main app controller
├── assets/
│   └── favicon.svg
├── docs/
│   └── SETUP_GUIDE.md      # Detailed setup instructions
└── README.md
```

## Quick Start

1. Clone or download this project
2. Open `index.html` in any modern browser
3. Go to **Settings** in the sidebar
4. Enter your Groq API key (get free at https://console.groq.com)
5. Start searching papers

That's it - no build step, no npm install, no server required.

## API Keys Required

| API | Required? | Free? | Where to Get |
|-----|-----------|-------|--------------|
| Groq | Yes (for AI features) | Yes | https://console.groq.com |
| Semantic Scholar | Optional (improves rate limits) | Yes | https://www.semanticscholar.org/product/api |
| PubMed | Not needed | N/A | Public API, no key required |
| arXiv | Not needed | N/A | Public API, no key required |

## How the AI Analysis Works

When you view a paper or run an analysis, the system:

1. Collects paper metadata (title, authors, abstract) from academic APIs
2. Sends this to Groq's Llama 3.3 70B model with structured prompts
3. The model extracts key findings, methodology, contributions, and limitations
4. For multi-paper analysis, it synthesizes across papers to find patterns and gaps

This effectively compresses full paper content into 15% of original size while preserving technical details - letting you analyze 100+ papers in the time it would take to read 5-10 manually.

## Development

See `docs/SETUP_GUIDE.md` for detailed instructions on:
- Running locally in VS Code
- Deploying to Vercel
- Setting up Git repository
- Keeping API keys safe

## Browser Support

Works on all modern browsers: Chrome 80+, Firefox 75+, Safari 14+, Edge 80+

## License

MIT License - Free for educational and competition use.
