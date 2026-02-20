const API = {
    searchArxiv: async function(query, maxResults) {
        maxResults = maxResults || Config.getMaxResults();
        let url = Config.ARXIV_API_URL + '?search_query=all:' + encodeURIComponent(query) +
                  '&start=0&max_results=' + maxResults + '&sortBy=relevance&sortOrder=descending';

        let response = await fetch(url);
        let text = await response.text();
        let parser = new DOMParser();
        let xml = parser.parseFromString(text, 'text/xml');
        let entries = xml.querySelectorAll('entry');
        let papers = [];

        entries.forEach(function(entry) {
            let authors = [];
            entry.querySelectorAll('author name').forEach(function(name) {
                authors.push(name.textContent);
            });

            let categories = [];
            entry.querySelectorAll('category').forEach(function(cat) {
                categories.push(cat.getAttribute('term'));
            });

            let idUrl = entry.querySelector('id').textContent;
            let arxivId = idUrl.split('/abs/').pop().split('v')[0];

            papers.push({
                id: 'arxiv_' + arxivId,
                arxivId: arxivId,
                title: entry.querySelector('title').textContent.replace(/\s+/g, ' ').trim(),
                authors: authors,
                abstract: entry.querySelector('summary').textContent.replace(/\s+/g, ' ').trim(),
                published: entry.querySelector('published').textContent.split('T')[0],
                updated: entry.querySelector('updated').textContent.split('T')[0],
                categories: categories,
                source: 'arxiv',
                url: 'https://arxiv.org/abs/' + arxivId,
                pdfUrl: 'https://arxiv.org/pdf/' + arxivId
            });
        });

        return papers;
    },

    searchPubMed: async function(query, maxResults) {
        maxResults = maxResults || Config.getMaxResults();
        let searchUrl = Config.PUBMED_SEARCH_URL + '?db=pubmed&term=' + encodeURIComponent(query) +
                        '&retmax=' + maxResults + '&retmode=json&sort=relevance';

        let searchResp = await fetch(searchUrl);
        let searchData = await searchResp.json();
        let ids = searchData.esearchresult.idlist;

        if (ids.length === 0) return [];

        let summaryUrl = Config.PUBMED_SUMMARY_URL + '?db=pubmed&id=' + ids.join(',') + '&retmode=json';
        let summaryResp = await fetch(summaryUrl);
        let summaryData = await summaryResp.json();

        let papers = [];
        let results = summaryData.result;

        ids.forEach(function(id) {
            let article = results[id];
            if (!article || !article.title) return;

            let authors = [];
            if (article.authors) {
                article.authors.forEach(function(a) {
                    authors.push(a.name);
                });
            }

            papers.push({
                id: 'pubmed_' + id,
                pmid: id,
                title: article.title,
                authors: authors,
                abstract: article.sorttitle || '',
                published: article.pubdate || '',
                source: 'pubmed',
                journal: article.fulljournalname || article.source || '',
                url: 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/',
                doi: article.elocationid || ''
            });
        });

        return papers;
    },

    fetchPubMedAbstracts: async function(ids) {
        let fetchUrl = Config.PUBMED_FETCH_URL + '?db=pubmed&id=' + ids.join(',') + '&retmode=xml&rettype=abstract';
        let response = await fetch(fetchUrl);
        let text = await response.text();
        let parser = new DOMParser();
        let xml = parser.parseFromString(text, 'text/xml');
        let articles = xml.querySelectorAll('PubmedArticle');
        let abstracts = {};

        articles.forEach(function(article) {
            let pmid = article.querySelector('PMID').textContent;
            let abstractEl = article.querySelector('AbstractText');
            if (abstractEl) {
                abstracts[pmid] = abstractEl.textContent;
            }
        });

        return abstracts;
    },

    searchSemanticScholar: async function(query, maxResults) {
        maxResults = maxResults || Config.getMaxResults();
        let url = Config.SEMANTIC_SCHOLAR_URL + '/paper/search?query=' + encodeURIComponent(query) +
                  '&limit=' + maxResults + '&fields=paperId,title,abstract,authors,year,citationCount,referenceCount,venue,openAccessPdf,externalIds';

        let headers = {};
        let semanticKey = Config.getSemanticKey();
        if (semanticKey) headers['x-api-key'] = semanticKey;

        let response = await fetch(url, { headers: headers });
        let data = await response.json();

        if (!data.data) return [];

        return data.data.map(function(paper) {
            let authors = paper.authors ? paper.authors.map(function(a) { return a.name; }) : [];
            return {
                id: 'semantic_' + paper.paperId,
                semanticId: paper.paperId,
                title: paper.title || '',
                authors: authors,
                abstract: paper.abstract || '',
                published: paper.year ? paper.year.toString() : '',
                source: 'semantic_scholar',
                citationCount: paper.citationCount || 0,
                referenceCount: paper.referenceCount || 0,
                venue: paper.venue || '',
                url: 'https://www.semanticscholar.org/paper/' + paper.paperId,
                pdfUrl: paper.openAccessPdf ? paper.openAccessPdf.url : null,
                doi: paper.externalIds ? paper.externalIds.DOI : null,
                arxivId: paper.externalIds ? paper.externalIds.ArXiv : null
            };
        });
    },

    getCitations: async function(paperId) {
        let url = Config.SEMANTIC_SCHOLAR_URL + '/paper/' + paperId +
                  '?fields=citations.paperId,citations.title,citations.authors,citations.year,citations.citationCount';

        let headers = {};
        let semanticKey = Config.getSemanticKey();
        if (semanticKey) headers['x-api-key'] = semanticKey;

        let response = await fetch(url, { headers: headers });
        let data = await response.json();
        return data.citations || [];
    },

    getReferences: async function(paperId) {
        let url = Config.SEMANTIC_SCHOLAR_URL + '/paper/' + paperId +
                  '?fields=references.paperId,references.title,references.authors,references.year,references.citationCount';

        let headers = {};
        let semanticKey = Config.getSemanticKey();
        if (semanticKey) headers['x-api-key'] = semanticKey;

        let response = await fetch(url, { headers: headers });
        let data = await response.json();
        return data.references || [];
    },

    getAuthorDetails: async function(authorName) {
        let url = Config.SEMANTIC_SCHOLAR_URL + '/author/search?query=' + encodeURIComponent(authorName) +
                  '&fields=name,paperCount,citationCount,hIndex,papers.title,papers.year,papers.citationCount,papers.venue';

        let headers = {};
        let semanticKey = Config.getSemanticKey();
        if (semanticKey) headers['x-api-key'] = semanticKey;

        let response = await fetch(url, { headers: headers });
        let data = await response.json();
        return data.data || [];
    },

    queryGroq: async function(messages, temperature) {
        temperature = temperature || 0.3;

        let isProxy = Config.isVercel();
        let url = Config.getGroqUrl();
        let headers = { 'Content-Type': 'application/json' };

        if (!isProxy) {
            let apiKey = Config.getGroqKey();
            if (!apiKey) throw new Error('Groq API key not configured. Go to Settings to add your key.');
            headers['Authorization'] = 'Bearer ' + apiKey;
        }

        let response = await fetch(url, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({
                model: Config.getModel(),
                messages: messages,
                temperature: temperature,
                max_tokens: 4096,
                stream: false
            })
        });

        if (!response.ok) {
            let errData = await response.json().catch(function() { return {}; });
            throw new Error(errData.error ? (errData.error.message || errData.error) : 'Groq API error: ' + response.status);
        }

        let data = await response.json();
        return data.choices[0].message.content;
    },

    summarizePaper: async function(paper) {
        let prompt = 'You are a research paper analyst. Given the following paper information, provide a structured analysis.\n\n' +
            'Title: ' + paper.title + '\n' +
            'Authors: ' + (paper.authors || []).join(', ') + '\n' +
            'Abstract: ' + (paper.abstract || 'Not available') + '\n\n' +
            'Provide:\n1. Key Findings (2-3 sentences)\n2. Methodology Summary\n3. Main Contributions\n4. Potential Limitations\n5. Relevance Score (1-10) and why';

        return await this.queryGroq([
            { role: 'system', content: 'You are a scientific literature analysis assistant. Be precise and technical.' },
            { role: 'user', content: prompt }
        ]);
    },

    searchAll: async function(query, source, maxResults) {
        let results = [];
        let promises = [];

        if (source === 'all' || source === 'arxiv') {
            promises.push(
                this.searchArxiv(query, maxResults).catch(function(e) { console.error('arXiv error:', e); return []; })
            );
        }

        if (source === 'all' || source === 'pubmed') {
            promises.push(
                this.searchPubMed(query, maxResults).catch(function(e) { console.error('PubMed error:', e); return []; })
            );
        }

        if (source === 'all' || source === 'semantic') {
            promises.push(
                this.searchSemanticScholar(query, maxResults).catch(function(e) { console.error('Semantic Scholar error:', e); return []; })
            );
        }

        let allResults = await Promise.all(promises);
        allResults.forEach(function(r) { results = results.concat(r); });

        if (source === 'all' || source === 'pubmed') {
            let pubmedPapers = results.filter(function(p) { return p.source === 'pubmed' && p.pmid; });
            if (pubmedPapers.length > 0) {
                let pmids = pubmedPapers.map(function(p) { return p.pmid; });
                try {
                    let abstracts = await this.fetchPubMedAbstracts(pmids);
                    results.forEach(function(p) {
                        if (p.pmid && abstracts[p.pmid]) {
                            p.abstract = abstracts[p.pmid];
                        }
                    });
                } catch(e) {
                    console.error('PubMed abstract fetch error:', e);
                }
            }
        }

        return results;
    }
};
