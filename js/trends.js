const Trends = {
    init: function() {
        let self = this;
        document.getElementById('analyzeTrendBtn').addEventListener('click', function() { self.analyzeTrends(); });
        document.getElementById('trendQuery').addEventListener('keydown', function(e) {
            if (e.key === 'Enter') self.analyzeTrends();
        });
    },

    analyzeTrends: async function() {
        let query = document.getElementById('trendQuery').value.trim();
        if (!query) return;

        document.getElementById('trendsLoading').style.display = 'flex';
        document.getElementById('trendsContent').innerHTML = '';

        try {
            let papers = await API.searchSemanticScholar(query, 50);

            if (papers.length === 0) {
                document.getElementById('trendsContent').innerHTML =
                    '<div class="placeholder-card"><h3>No papers found for this topic.</h3></div>';
                return;
            }

            let yearCounts = {};
            let authorCounts = {};
            let venueCounts = {};
            let totalCitations = 0;

            papers.forEach(function(p) {
                let year = p.published ? p.published.substring(0, 4) : 'Unknown';
                yearCounts[year] = (yearCounts[year] || 0) + 1;

                (p.authors || []).forEach(function(a) {
                    authorCounts[a] = (authorCounts[a] || 0) + 1;
                });

                if (p.venue) {
                    venueCounts[p.venue] = (venueCounts[p.venue] || 0) + 1;
                }

                totalCitations += (p.citationCount || 0);
            });

            let container = document.getElementById('trendsContent');
            container.innerHTML = '';

            this.renderMetrics(container, papers, totalCitations);
            this.renderYearChart(container, yearCounts);
            this.renderTopAuthors(container, authorCounts);
            this.renderTopVenues(container, venueCounts);
            this.renderMomentumCard(container, papers, yearCounts);

            if (Config.isConfigured()) {
                await this.renderAITrendAnalysis(container, query, papers);
            }

        } catch(e) {
            document.getElementById('trendsContent').innerHTML =
                '<div class="placeholder-card"><h3>Error analyzing trends</h3><p>' + e.message + '</p></div>';
        } finally {
            document.getElementById('trendsLoading').style.display = 'none';
        }
    },

    renderMetrics: function(container, papers, totalCitations) {
        let metricsHtml = '<div class="dashboard-metrics" style="grid-column: 1 / -1;">' +
            '<div class="metric-card"><div class="metric-val">' + papers.length + '</div><div class="metric-label">Papers Found</div></div>' +
            '<div class="metric-card"><div class="metric-val">' + totalCitations.toLocaleString() + '</div><div class="metric-label">Total Citations</div></div>' +
            '<div class="metric-card"><div class="metric-val">' + Math.round(totalCitations / papers.length) + '</div><div class="metric-label">Avg Citations</div></div>' +
            '<div class="metric-card"><div class="metric-val">' + this.countUniqueAuthors(papers) + '</div><div class="metric-label">Unique Authors</div></div>' +
            '</div>';
        container.insertAdjacentHTML('beforeend', metricsHtml);
    },

    countUniqueAuthors: function(papers) {
        let authors = {};
        papers.forEach(function(p) {
            (p.authors || []).forEach(function(a) { authors[a] = true; });
        });
        return Object.keys(authors).length;
    },

    renderYearChart: function(container, yearCounts) {
        let card = document.createElement('div');
        card.className = 'trend-card chart-wrapper';

        let years = Object.keys(yearCounts).filter(function(y) { return y !== 'Unknown'; }).sort();
        let maxCount = Math.max.apply(null, years.map(function(y) { return yearCounts[y]; }));

        let barsHtml = years.map(function(year) {
            let pct = (yearCounts[year] / maxCount) * 100;
            return '<div class="trend-bar">' +
                '<span class="trend-name">' + year + '</span>' +
                '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div>' +
                '<span class="trend-val">' + yearCounts[year] + '</span></div>';
        }).join('');

        card.innerHTML = '<h4>Publication Timeline</h4>' + barsHtml;
        container.appendChild(card);
    },

    renderTopAuthors: function(container, authorCounts) {
        let sorted = Object.entries(authorCounts).sort(function(a, b) { return b[1] - a[1]; }).slice(0, 10);
        let maxCount = sorted.length > 0 ? sorted[0][1] : 1;

        let card = document.createElement('div');
        card.className = 'trend-card chart-wrapper';

        let barsHtml = sorted.map(function(entry) {
            let pct = (entry[1] / maxCount) * 100;
            return '<div class="trend-bar">' +
                '<span class="trend-name">' + entry[0] + '</span>' +
                '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%; background: #38a169;"></div></div>' +
                '<span class="trend-val">' + entry[1] + '</span></div>';
        }).join('');

        card.innerHTML = '<h4>Top Authors by Publication Count</h4>' + barsHtml;
        container.appendChild(card);
    },

    renderTopVenues: function(container, venueCounts) {
        let sorted = Object.entries(venueCounts).sort(function(a, b) { return b[1] - a[1]; }).slice(0, 8);
        if (sorted.length === 0) return;

        let maxCount = sorted[0][1];
        let card = document.createElement('div');
        card.className = 'trend-card chart-wrapper';

        let barsHtml = sorted.map(function(entry) {
            let pct = (entry[1] / maxCount) * 100;
            return '<div class="trend-bar">' +
                '<span class="trend-name">' + entry[0].substring(0, 30) + '</span>' +
                '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%; background: #d69e2e;"></div></div>' +
                '<span class="trend-val">' + entry[1] + '</span></div>';
        }).join('');

        card.innerHTML = '<h4>Top Publication Venues</h4>' + barsHtml;
        container.appendChild(card);
    },

    renderMomentumCard: function(container, papers, yearCounts) {
        let years = Object.keys(yearCounts).filter(function(y) { return y !== 'Unknown'; }).sort();
        let recentYears = years.slice(-3);
        let olderYears = years.slice(0, -3);

        let recentCount = 0;
        let olderCount = 0;
        recentYears.forEach(function(y) { recentCount += yearCounts[y] || 0; });
        olderYears.forEach(function(y) { olderCount += yearCounts[y] || 0; });

        let momentum = olderCount > 0 ? ((recentCount - olderCount) / olderCount * 100).toFixed(1) : 'N/A';
        let direction = parseFloat(momentum) > 0 ? 'Growing' : parseFloat(momentum) < 0 ? 'Declining' : 'Stable';

        let card = document.createElement('div');
        card.className = 'trend-card';
        card.innerHTML = '<h3>Research Momentum</h3>' +
            '<p style="font-size: 2rem; font-weight: 700; color: var(--accent); margin: 0.5rem 0;">' +
            (momentum !== 'N/A' ? momentum + '%' : 'N/A') + '</p>' +
            '<p>Direction: <strong>' + direction + '</strong></p>' +
            '<p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 0.5rem;">' +
            'Based on comparison of recent vs. earlier publication volumes in the retrieved dataset.</p>';
        container.appendChild(card);
    },

    renderAITrendAnalysis: async function(container, query, papers) {
        let card = document.createElement('div');
        card.className = 'trend-card';
        card.style.gridColumn = '1 / -1';
        card.innerHTML = '<h3>AI Trend Analysis</h3><div class="summary-loading"><div class="mini-spinner"></div>Analyzing research landscape...</div>';
        container.appendChild(card);

        let paperSummaries = papers.slice(0, 20).map(function(p) {
            return p.title + ' (' + p.published + ') - Citations: ' + (p.citationCount || 0);
        }).join('\n');

        try {
            let result = await API.queryGroq([
                { role: 'system', content: 'You are a research trend analyst. Be specific, data-driven, and concise.' },
                { role: 'user', content: 'Analyze research trends for the field: "' + query + '"\n\n' +
                    'Based on these recent papers:\n' + paperSummaries + '\n\n' +
                    'Provide:\n1. Current State of Research (2-3 sentences)\n' +
                    '2. Top 3 Emerging Sub-topics\n3. Key Research Gaps\n' +
                    '4. Predicted Future Directions\n5. Recommended Entry Points for New Researchers' }
            ]);

            card.innerHTML = '<h3>AI Trend Analysis</h3><div class="content" style="font-size: 0.875rem; line-height: 1.65;">' +
                result.replace(/\n/g, '<br>') + '</div>';
        } catch(e) {
            card.innerHTML = '<h3>AI Trend Analysis</h3><p><em>Error: ' + e.message + '</em></p>';
        }
    }
};
