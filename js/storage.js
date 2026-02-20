const Storage = {
    KEYS: {
        SAVED_PAPERS: 'scilit_saved_papers',
        ANNOTATIONS: 'scilit_annotations',
        SEARCH_HISTORY: 'scilit_search_history',
        CHAT_HISTORY: 'scilit_chat_history'
    },

    get: function(key) {
        try {
            let data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch(e) {
            return null;
        }
    },

    set: function(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch(e) {
            return false;
        }
    },

    getSavedPapers: function() {
        return this.get(this.KEYS.SAVED_PAPERS) || [];
    },

    savePaper: function(paper) {
        let papers = this.getSavedPapers();
        let exists = papers.find(function(p) { return p.id === paper.id; });
        if (!exists) {
            papers.unshift(paper);
            this.set(this.KEYS.SAVED_PAPERS, papers);
        }
        return !exists;
    },

    removePaper: function(paperId) {
        let papers = this.getSavedPapers();
        papers = papers.filter(function(p) { return p.id !== paperId; });
        this.set(this.KEYS.SAVED_PAPERS, papers);
    },

    isPaperSaved: function(paperId) {
        let papers = this.getSavedPapers();
        return papers.some(function(p) { return p.id === paperId; });
    },

    getAnnotations: function(paperId) {
        let all = this.get(this.KEYS.ANNOTATIONS) || {};
        return all[paperId] || [];
    },

    addAnnotation: function(paperId, annotation) {
        let all = this.get(this.KEYS.ANNOTATIONS) || {};
        if (!all[paperId]) all[paperId] = [];
        annotation.id = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
        annotation.timestamp = new Date().toISOString();
        all[paperId].push(annotation);
        this.set(this.KEYS.ANNOTATIONS, all);
        return annotation;
    },

    removeAnnotation: function(paperId, annotationId) {
        let all = this.get(this.KEYS.ANNOTATIONS) || {};
        if (all[paperId]) {
            all[paperId] = all[paperId].filter(function(a) { return a.id !== annotationId; });
            this.set(this.KEYS.ANNOTATIONS, all);
        }
    },

    getChatHistory: function() {
        return this.get(this.KEYS.CHAT_HISTORY) || [];
    },

    addChatMessage: function(role, content) {
        let history = this.getChatHistory();
        history.push({ role: role, content: content, timestamp: new Date().toISOString() });
        if (history.length > 50) history = history.slice(-50);
        this.set(this.KEYS.CHAT_HISTORY, history);
    },

    addSearchHistory: function(query) {
        let history = this.get(this.KEYS.SEARCH_HISTORY) || [];
        history = history.filter(function(h) { return h !== query; });
        history.unshift(query);
        if (history.length > 20) history = history.slice(0, 20);
        this.set(this.KEYS.SEARCH_HISTORY, history);
    },

    exportAll: function() {
        let data = {
            savedPapers: this.getSavedPapers(),
            annotations: this.get(this.KEYS.ANNOTATIONS) || {},
            chatHistory: this.getChatHistory(),
            searchHistory: this.get(this.KEYS.SEARCH_HISTORY) || [],
            exportDate: new Date().toISOString()
        };
        let blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        let url = URL.createObjectURL(blob);
        let a = document.createElement('a');
        a.href = url;
        a.download = 'scilit_export_' + new Date().toISOString().split('T')[0] + '.json';
        a.click();
        URL.revokeObjectURL(url);
    },

    clearAll: function() {
        Object.values(this.KEYS).forEach(function(key) {
            localStorage.removeItem(key);
        });
    },

    updateSavedCount: function() {
        let count = this.getSavedPapers().length;
        let el = document.querySelector('#savedCount span');
        if (el) el.textContent = count;
    }
};
