const Analysis = {
    init: function() {
        let self = this;
        document.getElementById('runAnalysisBtn').addEventListener('click', function() { self.runComparison(); });
        document.getElementById('compareSavedBtn').addEventListener('click', function() { self.compareSaved(); });
        document.getElementById('gapAnalysisBtn').addEventListener('click', function() { self.findGaps(); });
    },

    runComparison: async function() {
        let input = document.getElementById('analysisInput').value.trim();
        if (!input) return;

        if (!Config.isConfigured()) {
            alert('Configure your Groq API key in Settings first.');
            return;
        }

        document.getElementById('analysisLoading').style.display = 'flex';
        document.getElementById('analysisResults').innerHTML = '';

        let queries = input.split('\n').filter(function(q) { return q.trim().length > 0; });

        try {
            let allPapers = [];
            for (let i = 0; i < queries.length; i++) {
                let q = queries[i].trim();
                let papers = await API.searchSemanticScholar(q, 3);
                if (papers.length > 0) allPapers.push(papers[0]);
            }

            if (allPapers.length < 2) {
                document.getElementById('analysisResults').innerHTML =
                    '<div class="placeholder-card"><h3>Need at least 2 papers to compare.</h3></div>';
                return;
            }

            let papersDescription = allPapers.map(function(p, i) {
                return 'Paper ' + (i + 1) + ':\nTitle: ' + p.title +
                    '\nAuthors: ' + (p.authors || []).join(', ') +
                    '\nYear: ' + p.published +
                    '\nCitations: ' + (p.citationCount || 0) +
                    '\nAbstract: ' + (p.abstract || 'N/A').substring(0, 300);
            }).join('\n\n');

            let result = await API.queryGroq([
                { role: 'system', content: 'You are a comparative research analyst. Create detailed, structured comparisons. Use markdown tables where helpful.' },
                { role: 'user', content: 'Compare these research papers in detail:\n\n' + papersDescription +
                    '\n\nProvide:\n1. Methodology Comparison (table format)\n' +
                    '2. Key Findings Comparison\n3. Strengths and Weaknesses of Each\n' +
                    '4. Complementary Aspects\n5. Research Gaps Between Them\n' +
                    '6. Synthesis: What combining these works tells us' }
            ]);

            this.renderComparisonResults(allPapers, result);

        } catch(e) {
            document.getElementById('analysisResults').innerHTML =
                '<div class="placeholder-card"><h3>Analysis Error</h3><p>' + e.message + '</p></div>';
        } finally {
            document.getElementById('analysisLoading').style.display = 'none';
        }
    },

    renderComparisonResults: function(papers, analysis) {
        let container = document.getElementById('analysisResults');
        container.innerHTML = '';

        let papersCard = document.createElement('div');
        papersCard.className = 'analysis-card';
        let tableHtml = '<table class="comparison-table"><thead><tr><th>Property</th>';
        papers.forEach(function(p, i) { tableHtml += '<th>Paper ' + (i + 1) + '</th>'; });
        tableHtml += '</tr></thead><tbody>';

        let rows = [
            { label: 'Title', key: 'title' },
            { label: 'Year', key: 'published' },
            { label: 'Citations', key: 'citationCount' },
            { label: 'Venue', key: 'venue' }
        ];

        rows.forEach(function(row) {
            tableHtml += '<tr><td><strong>' + row.label + '</strong></td>';
            papers.forEach(function(p) {
                let val = p[row.key];
                if (val === undefined || val === null) val = 'N/A';
                tableHtml += '<td>' + val + '</td>';
            });
            tableHtml += '</tr>';
        });

        tableHtml += '</tbody></table>';
        papersCard.innerHTML = '<h3>Papers Overview</h3>' + tableHtml;
        container.appendChild(papersCard);

        let analysisCard = document.createElement('div');
        analysisCard.className = 'analysis-card';
        analysisCard.innerHTML = '<h3>Comparative Analysis</h3>' +
            '<div class="content">' + this.formatAnalysis(analysis) + '</div>';
        container.appendChild(analysisCard);
    },

    formatAnalysis: function(text) {
        let html = text;
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\n\n/g, '</p><p>');
        html = html.replace(/\n/g, '<br>');
        return '<p>' + html + '</p>';
    },

    compareSaved: async function() {
        let saved = Storage.getSavedPapers();
        if (saved.length < 2) {
            alert('Save at least 2 papers first to compare them.');
            return;
        }

        document.getElementById('analysisInput').value = saved.slice(0, 5).map(function(p) { return p.title; }).join('\n');
        await this.runComparison();
    },

    findGaps: async function() {
        if (!Config.isConfigured()) {
            alert('Configure your Groq API key in Settings first.');
            return;
        }

        let saved = Storage.getSavedPapers();
        let searchResults = Search.currentResults || [];
        let papers = saved.length > 0 ? saved : searchResults;

        if (papers.length === 0) {
            alert('Search for papers or save some papers first to identify research gaps.');
            return;
        }

        document.getElementById('analysisLoading').style.display = 'flex';
        document.getElementById('analysisResults').innerHTML = '';

        let papersText = papers.slice(0, 15).map(function(p) {
            return p.title + ' (' + p.published + '): ' + (p.abstract || '').substring(0, 150);
        }).join('\n');

        try {
            let result = await API.queryGroq([
                { role: 'system', content: 'You are a research gap analyst. Identify unexplored areas and opportunities.' },
                { role: 'user', content: 'Based on these papers, identify research gaps and opportunities:\n\n' +
                    papersText + '\n\nProvide:\n1. Top 5 Research Gaps (unexplored areas)\n' +
                    '2. Methodological Gaps\n3. Cross-disciplinary Opportunities\n' +
                    '4. Suggested Research Questions\n5. Potential Impact of Filling Each Gap' }
            ]);

            let container = document.getElementById('analysisResults');
            let card = document.createElement('div');
            card.className = 'gap-card';
            card.innerHTML = '<h4>Research Gap Analysis</h4>' +
                '<p>' + result.replace(/\n/g, '<br>') + '</p>';
            container.appendChild(card);

        } catch(e) {
            document.getElementById('analysisResults').innerHTML =
                '<div class="placeholder-card"><h3>Error</h3><p>' + e.message + '</p></div>';
        } finally {
            document.getElementById('analysisLoading').style.display = 'none';
        }
    }
};
