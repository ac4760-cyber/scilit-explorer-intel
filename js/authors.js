const Authors = {
    init: function() {
        let self = this;
        document.getElementById('authorSearchBtn').addEventListener('click', function() { self.searchAuthor(); });
        document.getElementById('authorSearchInput').addEventListener('keydown', function(e) {
            if (e.key === 'Enter') self.searchAuthor();
        });
    },

    searchAuthor: async function() {
        let query = document.getElementById('authorSearchInput').value.trim();
        if (!query) return;

        document.getElementById('authorLoading').style.display = 'flex';
        document.getElementById('authorResults').innerHTML = '';

        try {
            let authors = await API.getAuthorDetails(query);

            if (!authors || authors.length === 0) {
                document.getElementById('authorResults').innerHTML =
                    '<div class="placeholder-card"><h3>No authors found</h3><p>Try a different name.</p></div>';
                return;
            }

            let container = document.getElementById('authorResults');
            container.innerHTML = '';

            let self = this;
            authors.slice(0, 5).forEach(function(author) {
                self.renderAuthorCard(container, author);
            });

            if (Config.isConfigured() && authors.length > 0) {
                await this.generateImpactAnalysis(container, authors[0]);
            }

        } catch(e) {
            document.getElementById('authorResults').innerHTML =
                '<div class="placeholder-card"><h3>Error</h3><p>' + e.message + '</p></div>';
        } finally {
            document.getElementById('authorLoading').style.display = 'none';
        }
    },

    renderAuthorCard: function(container, author) {
        let card = document.createElement('div');
        card.className = 'author-card';

        let papers = author.papers || [];
        let topPapers = papers.sort(function(a, b) {
            return (b.citationCount || 0) - (a.citationCount || 0);
        }).slice(0, 5);

        let yearDistribution = {};
        papers.forEach(function(p) {
            if (p.year) {
                yearDistribution[p.year] = (yearDistribution[p.year] || 0) + 1;
            }
        });

        let years = Object.keys(yearDistribution).sort();
        let recentYears = years.slice(-5);
        let totalRecentPapers = 0;
        recentYears.forEach(function(y) { totalRecentPapers += yearDistribution[y]; });
        let avgPerYear = recentYears.length > 0 ? (totalRecentPapers / recentYears.length).toFixed(1) : 0;

        card.innerHTML =
            '<h3>' + (author.name || 'Unknown') + '</h3>' +
            '<div class="author-stats">' +
                '<div class="author-stat"><span class="val">' + (author.paperCount || papers.length || 0) + '</span><span class="label">Papers</span></div>' +
                '<div class="author-stat"><span class="val">' + (author.citationCount || 0).toLocaleString() + '</span><span class="label">Citations</span></div>' +
                '<div class="author-stat"><span class="val">' + (author.hIndex || 'N/A') + '</span><span class="label">h-Index</span></div>' +
                '<div class="author-stat"><span class="val">' + avgPerYear + '</span><span class="label">Papers/Year</span></div>' +
            '</div>' +
            (topPapers.length > 0 ? '<h4 style="font-size: 0.88rem; margin-top: 1rem; margin-bottom: 0.5rem;">Top Papers by Citations</h4>' +
                '<div style="font-size: 0.82rem;">' + topPapers.map(function(p) {
                    return '<div style="padding: 0.35rem 0; border-bottom: 1px solid var(--border-light);">' +
                        '<span style="color: var(--text-primary);">' + (p.title || 'Untitled') + '</span>' +
                        '<span style="color: var(--text-muted); margin-left: 0.5rem;">(' + (p.year || 'N/A') + ', ' + (p.citationCount || 0) + ' cit.)</span></div>';
                }).join('') + '</div>' : '') +
            (years.length > 0 ? this.renderMiniTimeline(yearDistribution, years) : '');

        container.appendChild(card);
    },

    renderMiniTimeline: function(yearDist, years) {
        let maxCount = Math.max.apply(null, years.map(function(y) { return yearDist[y]; }));
        let recentYears = years.slice(-10);

        let barsHtml = recentYears.map(function(year) {
            let height = Math.max(4, (yearDist[year] / maxCount) * 40);
            return '<div style="display:flex; flex-direction:column; align-items:center; gap:2px;">' +
                '<div style="width:16px; height:' + height + 'px; background:var(--accent); border-radius:2px;"></div>' +
                '<span style="font-size:0.65rem; color:var(--text-muted);">' + year.substring(2) + '</span></div>';
        }).join('');

        return '<h4 style="font-size: 0.88rem; margin-top: 1rem; margin-bottom: 0.5rem;">Publication Timeline</h4>' +
            '<div style="display:flex; align-items:flex-end; gap:4px; padding: 0.5rem 0;">' + barsHtml + '</div>';
    },

    generateImpactAnalysis: async function(container, author) {
        let card = document.createElement('div');
        card.className = 'author-card';
        card.innerHTML = '<h3>AI Impact Analysis</h3><div class="summary-loading"><div class="mini-spinner"></div>Analyzing research impact...</div>';
        container.appendChild(card);

        let papers = (author.papers || []).slice(0, 15);
        let papersText = papers.map(function(p) {
            return p.title + ' (' + (p.year || 'N/A') + ') - ' + (p.citationCount || 0) + ' citations' +
                (p.venue ? ' - ' + p.venue : '');
        }).join('\n');

        try {
            let result = await API.queryGroq([
                { role: 'system', content: 'You are an academic impact analyst. Provide specific, data-driven analysis.' },
                { role: 'user', content: 'Analyze the research impact of ' + author.name + '.\n\n' +
                    'Stats: ' + (author.paperCount || 0) + ' papers, ' + (author.citationCount || 0) + ' citations, h-index: ' + (author.hIndex || 'N/A') + '\n\n' +
                    'Recent papers:\n' + papersText + '\n\n' +
                    'Provide:\n1. Research Focus Areas\n2. Impact Assessment\n' +
                    '3. Collaboration Patterns (based on paper venues/topics)\n' +
                    '4. Career Trajectory Analysis\n5. Compared to Typical Researcher in the Field' }
            ]);

            card.innerHTML = '<h3>AI Impact Analysis for ' + author.name + '</h3>' +
                '<div style="font-size: 0.875rem; line-height: 1.65; color: var(--text-secondary);">' +
                result.replace(/\n/g, '<br>') + '</div>';
        } catch(e) {
            card.innerHTML = '<h3>AI Impact Analysis</h3><p><em>Error: ' + e.message + '</em></p>';
        }
    }
};
