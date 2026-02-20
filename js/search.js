const Search = {
    currentResults: [],

    init: function() {
        let self = this;
        document.getElementById('searchBtn').addEventListener('click', function() { self.performSearch(); });
        document.getElementById('searchInput').addEventListener('keydown', function(e) {
            if (e.key === 'Enter') self.performSearch();
        });
        document.getElementById('analyzeAllBtn').addEventListener('click', function() { self.analyzeAll(); });
    },

    performSearch: async function() {
        let query = document.getElementById('searchInput').value.trim();
        if (!query) return;

        let source = document.getElementById('filterSource').value;
        let maxResults = Config.getMaxResults();

        document.getElementById('searchLoading').style.display = 'flex';
        document.getElementById('searchResults').innerHTML = '';
        document.getElementById('resultsHeader').style.display = 'none';

        Storage.addSearchHistory(query);

        try {
            let results = await API.searchAll(query, source, maxResults);
            results = this.applyFilters(results);
            this.currentResults = results;
            this.renderResults(results);
        } catch(e) {
            document.getElementById('searchResults').innerHTML =
                '<div class="placeholder-card"><h3>Search Error</h3><p>' + e.message + '</p></div>';
        } finally {
            document.getElementById('searchLoading').style.display = 'none';
        }
    },

    applyFilters: function(results) {
        let yearFilter = document.getElementById('filterYear').value;
        let sortFilter = document.getElementById('filterSort').value;

        if (yearFilter !== 'all') {
            let minYear = parseInt(yearFilter);
            results = results.filter(function(p) {
                let year = parseInt(p.published);
                return year >= minYear;
            });
        }

        if (sortFilter === 'date') {
            results.sort(function(a, b) { return b.published.localeCompare(a.published); });
        } else if (sortFilter === 'citations') {
            results.sort(function(a, b) { return (b.citationCount || 0) - (a.citationCount || 0); });
        }

        return results;
    },

    renderResults: function(results) {
        let container = document.getElementById('searchResults');
        container.innerHTML = '';

        document.getElementById('resultsHeader').style.display = 'flex';
        document.getElementById('resultsCount').textContent = results.length + ' results found';

        if (results.length > 0) {
            document.getElementById('analyzeAllBtn').style.display = 'inline-block';
        }

        if (results.length === 0) {
            container.innerHTML = '<div class="placeholder-card"><h3>No results found</h3><p>Try different keywords or a broader search.</p></div>';
            return;
        }

        let self = this;
        results.forEach(function(paper) {
            let card = document.createElement('div');
            card.className = 'paper-card';

            let sourceTag = 'tag-' + (paper.source === 'semantic_scholar' ? 'semantic' : paper.source);
            let sourceLabel = paper.source === 'semantic_scholar' ? 'Semantic Scholar' :
                              paper.source === 'arxiv' ? 'arXiv' : 'PubMed';

            let meta = [];
            if (paper.published) meta.push('<span>' + paper.published + '</span>');
            if (paper.citationCount !== undefined) meta.push('<span>' + paper.citationCount + ' citations</span>');
            if (paper.venue) meta.push('<span>' + paper.venue + '</span>');
            if (paper.journal) meta.push('<span>' + paper.journal + '</span>');

            let savedClass = Storage.isPaperSaved(paper.id) ? 'btn-primary' : 'btn-outline';

            card.innerHTML =
                '<div class="paper-source"><span class="tag ' + sourceTag + '">' + sourceLabel + '</span></div>' +
                '<div class="paper-title">' + paper.title + '</div>' +
                '<div class="paper-authors">' + (paper.authors || []).slice(0, 4).join(', ') +
                    (paper.authors && paper.authors.length > 4 ? ' et al.' : '') + '</div>' +
                '<div class="paper-abstract">' + (paper.abstract || 'Abstract not available.') + '</div>' +
                '<div class="paper-meta">' + meta.join('') + '</div>' +
                '<div class="paper-actions">' +
                    '<button class="btn-outline btn-sm view-btn">View Details</button>' +
                    '<button class="' + savedClass + ' btn-sm save-btn">' +
                        (Storage.isPaperSaved(paper.id) ? 'Saved' : 'Save') + '</button>' +
                    '<a href="' + paper.url + '" target="_blank" class="btn-outline btn-sm">Open Source</a>' +
                '</div>';

            card.querySelector('.view-btn').addEventListener('click', function(e) {
                e.stopPropagation();
                self.showPaperModal(paper);
            });

            card.querySelector('.save-btn').addEventListener('click', function(e) {
                e.stopPropagation();
                self.toggleSave(paper, e.target);
            });

            container.appendChild(card);
        });
    },

    toggleSave: function(paper, btn) {
        if (Storage.isPaperSaved(paper.id)) {
            Storage.removePaper(paper.id);
            btn.textContent = 'Save';
            btn.className = 'btn-outline btn-sm save-btn';
        } else {
            Storage.savePaper(paper);
            btn.textContent = 'Saved';
            btn.className = 'btn-primary btn-sm save-btn';
        }
        Storage.updateSavedCount();
    },

    showPaperModal: function(paper) {
        let modal = document.getElementById('paperModal');
        let body = document.getElementById('modalBody');

        let meta = [];
        if (paper.published) meta.push(paper.published);
        if (paper.source) meta.push(paper.source === 'semantic_scholar' ? 'Semantic Scholar' :
                                     paper.source === 'arxiv' ? 'arXiv' : 'PubMed');
        if (paper.citationCount !== undefined) meta.push(paper.citationCount + ' citations');
        if (paper.venue) meta.push(paper.venue);
        if (paper.journal) meta.push(paper.journal);

        body.innerHTML =
            '<div class="modal-paper-title">' + paper.title + '</div>' +
            '<div class="modal-paper-authors">' + (paper.authors || []).join(', ') + '</div>' +
            '<div class="modal-paper-meta">' + meta.map(function(m) { return '<span>' + m + '</span>'; }).join('') + '</div>' +
            '<div class="modal-section"><h4>Abstract</h4><p>' + (paper.abstract || 'Not available.') + '</p></div>' +
            '<div class="modal-section" id="aiSummarySection"><h4>AI Analysis</h4>' +
                '<div class="summary-loading" id="summaryLoading"><div class="mini-spinner"></div>Generating analysis...</div>' +
                '<div class="content-text" id="summaryContent" style="display:none;"></div></div>' +
            '<div class="modal-actions">' +
                '<button class="btn-primary btn-sm" id="modalSaveBtn">' +
                    (Storage.isPaperSaved(paper.id) ? 'Saved' : 'Save Paper') + '</button>' +
                '<a href="' + paper.url + '" target="_blank" class="btn-outline btn-sm">Open Source</a>' +
                (paper.pdfUrl ? '<a href="' + paper.pdfUrl + '" target="_blank" class="btn-outline btn-sm">PDF</a>' : '') +
                '<button class="btn-outline btn-sm" id="modalCiteBtn">Copy Citation</button>' +
            '</div>';

        modal.style.display = 'flex';

        document.getElementById('modalSaveBtn').addEventListener('click', function() {
            if (Storage.isPaperSaved(paper.id)) {
                Storage.removePaper(paper.id);
                this.textContent = 'Save Paper';
                this.className = 'btn-outline btn-sm';
            } else {
                Storage.savePaper(paper);
                this.textContent = 'Saved';
                this.className = 'btn-primary btn-sm';
            }
            Storage.updateSavedCount();
        });

        document.getElementById('modalCiteBtn').addEventListener('click', function() {
            let citation = (paper.authors || []).join(', ') + '. "' + paper.title + '." ' +
                          (paper.journal || paper.venue || paper.source) + ', ' + paper.published + '.';
            navigator.clipboard.writeText(citation).then(function() {
                document.getElementById('modalCiteBtn').textContent = 'Copied!';
                setTimeout(function() { document.getElementById('modalCiteBtn').textContent = 'Copy Citation'; }, 2000);
            });
        });

        this.generateAISummary(paper);
    },

    generateAISummary: async function(paper) {
        let loadingEl = document.getElementById('summaryLoading');
        let contentEl = document.getElementById('summaryContent');

        if (!Config.isConfigured()) {
            loadingEl.style.display = 'none';
            contentEl.style.display = 'block';
            contentEl.innerHTML = '<em>Configure your Groq API key in Settings to enable AI analysis.</em>';
            return;
        }

        try {
            let summary = await API.summarizePaper(paper);
            loadingEl.style.display = 'none';
            contentEl.style.display = 'block';
            contentEl.innerHTML = summary.replace(/\n/g, '<br>');
        } catch(e) {
            loadingEl.style.display = 'none';
            contentEl.style.display = 'block';
            contentEl.innerHTML = '<em>Error generating analysis: ' + e.message + '</em>';
        }
    },

    analyzeAll: async function() {
        if (!Config.isConfigured()) {
            alert('Configure your Groq API key in Settings first.');
            return;
        }

        if (this.currentResults.length === 0) return;

        let papersText = this.currentResults.slice(0, 15).map(function(p, i) {
            return (i + 1) + '. ' + p.title + ' (' + (p.published || 'N/A') + ') - ' +
                   (p.abstract || '').substring(0, 200);
        }).join('\n');

        let prompt = 'Analyze these research papers found in a search. Provide:\n' +
            '1. Common themes across the papers\n' +
            '2. Key methodological approaches\n' +
            '3. Research gaps you identify\n' +
            '4. Suggested reading order for a newcomer\n' +
            '5. Emerging trends\n\nPapers:\n' + papersText;

        let btn = document.getElementById('analyzeAllBtn');
        btn.textContent = 'Analyzing...';
        btn.disabled = true;

        try {
            let result = await API.queryGroq([
                { role: 'system', content: 'You are a literature review expert. Provide concise, structured analysis.' },
                { role: 'user', content: prompt }
            ]);

            let analysisDiv = document.createElement('div');
            analysisDiv.className = 'analysis-card';
            analysisDiv.innerHTML = '<h3>Batch Analysis of Search Results</h3>' +
                '<div class="content">' + result.replace(/\n/g, '<br>') + '</div>';

            let container = document.getElementById('searchResults');
            container.insertBefore(analysisDiv, container.firstChild);
        } catch(e) {
            alert('Analysis error: ' + e.message);
        } finally {
            btn.textContent = 'Analyze All with AI';
            btn.disabled = false;
        }
    }
};
