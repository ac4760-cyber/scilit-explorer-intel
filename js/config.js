const Config = {
    GROQ_DIRECT_URL: 'https://api.groq.com/openai/v1/chat/completions',
    GROQ_PROXY_URL: '/api/groq',
    ARXIV_API_URL: 'https://export.arxiv.org/api/query',
    PUBMED_SEARCH_URL: 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi',
    PUBMED_FETCH_URL: 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi',
    PUBMED_SUMMARY_URL: 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi',
    SEMANTIC_SCHOLAR_URL: 'https://api.semanticscholar.org/graph/v1',
    DEFAULT_MAX_RESULTS: 20,
    GROQ_MODEL: 'llama-3.3-70b-versatile',

    isVercel: function() {
        return window.location.hostname.includes('vercel.app') ||
               window.location.hostname.includes('.vercel.') ||
               localStorage.getItem('scilit_use_proxy') === 'true';
    },

    getGroqUrl: function() {
        return this.isVercel() ? this.GROQ_PROXY_URL : this.GROQ_DIRECT_URL;
    },

    getGroqKey: function() {
        return localStorage.getItem('scilit_groq_key') || '';
    },

    getSemanticKey: function() {
        return localStorage.getItem('scilit_semantic_key') || '';
    },

    getModel: function() {
        return localStorage.getItem('scilit_model') || this.GROQ_MODEL;
    },

    getMaxResults: function() {
        return parseInt(localStorage.getItem('scilit_max_results')) || this.DEFAULT_MAX_RESULTS;
    },

    saveSettings: function(groqKey, semanticKey, model, maxResults) {
        if (groqKey) localStorage.setItem('scilit_groq_key', groqKey);
        if (semanticKey) localStorage.setItem('scilit_semantic_key', semanticKey);
        if (model) localStorage.setItem('scilit_model', model);
        if (maxResults) localStorage.setItem('scilit_max_results', maxResults);
    },

    isConfigured: function() {
        if (this.isVercel()) return true;
        return this.getGroqKey().length > 0;
    }
};
