const App = {
    currentView: 'search',

    init: function() {
        this.setupNavigation();
        this.setupModal();
        this.setupSettings();
        this.checkApiStatus();

        Search.init();
        CitationGraph.init();
        Trends.init();
        Analysis.init();
        QnA.init();
        Annotations.init();
        Authors.init();

        Storage.updateSavedCount();
    },

    setupNavigation: function() {
        let self = this;
        let navItems = document.querySelectorAll('.nav-item');

        navItems.forEach(function(item) {
            item.addEventListener('click', function() {
                let view = this.getAttribute('data-view');
                self.switchView(view);

                let sidebar = document.getElementById('sidebar');
                if (sidebar.classList.contains('open')) {
                    sidebar.classList.remove('open');
                }
            });
        });

        document.getElementById('menuToggle').addEventListener('click', function() {
            document.getElementById('sidebar').classList.toggle('open');
        });

        document.getElementById('savedCount').addEventListener('click', function() {
            self.switchView('annotations');
        });
    },

    switchView: function(viewName) {
        document.querySelectorAll('.view').forEach(function(v) {
            v.classList.remove('active');
        });
        document.querySelectorAll('.nav-item').forEach(function(n) {
            n.classList.remove('active');
        });

        let viewEl = document.getElementById('view-' + viewName);
        if (viewEl) viewEl.classList.add('active');

        let navEl = document.querySelector('.nav-item[data-view="' + viewName + '"]');
        if (navEl) navEl.classList.add('active');

        let labels = {
            'search': 'Paper Search',
            'citation-graph': 'Citation Network',
            'trends': 'Research Trends',
            'analysis': 'Comparative Analysis',
            'qna': 'Research Q&A',
            'annotations': 'Annotations',
            'authors': 'Author Impact',
            'settings': 'Settings'
        };
        document.getElementById('breadcrumb').textContent = labels[viewName] || viewName;

        this.currentView = viewName;

        if (viewName === 'citation-graph') {
            setTimeout(function() { CitationGraph.resizeCanvas(); }, 100);
        }

        if (viewName === 'annotations') {
            Annotations.refresh();
        }
    },

    setupModal: function() {
        let modal = document.getElementById('paperModal');

        document.getElementById('modalClose').addEventListener('click', function() {
            modal.style.display = 'none';
        });

        modal.querySelector('.modal-overlay').addEventListener('click', function() {
            modal.style.display = 'none';
        });

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && modal.style.display === 'flex') {
                modal.style.display = 'none';
            }
        });
    },

    setupSettings: function() {
        let self = this;

        let savedGroqKey = Config.getGroqKey();
        let savedSemanticKey = Config.getSemanticKey();
        let savedModel = Config.getModel();
        let savedMaxResults = Config.getMaxResults();

        if (savedGroqKey) document.getElementById('groqApiKey').value = savedGroqKey;
        if (savedSemanticKey) document.getElementById('semanticApiKey').value = savedSemanticKey;
        document.getElementById('aiModel').value = savedModel;
        document.getElementById('maxResults').value = savedMaxResults;

        let modeInfo = document.getElementById('deployModeInfo');
        if (Config.isVercel()) {
            modeInfo.innerHTML = '<span style="color:var(--success); font-weight:600;">Vercel Proxy Mode</span> — AI calls route through the server. Your API key is safe on the server side. No need to enter a Groq key below.';
        } else {
            modeInfo.innerHTML = '<span style="color:var(--accent); font-weight:600;">Local / Direct Mode</span> — AI calls go directly from your browser to Groq. Enter your API key below.';
        }

        document.getElementById('toggleKeyVisibility').addEventListener('click', function() {
            let input = document.getElementById('groqApiKey');
            if (input.type === 'password') {
                input.type = 'text';
                this.textContent = 'Hide';
            } else {
                input.type = 'password';
                this.textContent = 'Show';
            }
        });

        document.getElementById('saveSettingsBtn').addEventListener('click', function() {
            let groqKey = document.getElementById('groqApiKey').value.trim();
            let semanticKey = document.getElementById('semanticApiKey').value.trim();
            let model = document.getElementById('aiModel').value;
            let maxResults = document.getElementById('maxResults').value;

            Config.saveSettings(groqKey, semanticKey, model, maxResults);
            self.checkApiStatus();

            let msg = document.getElementById('settingsMsg');
            msg.textContent = 'Settings saved successfully!';
            msg.className = 'settings-msg success';
            setTimeout(function() { msg.textContent = ''; msg.className = 'settings-msg'; }, 3000);
        });

        document.getElementById('exportDataBtn').addEventListener('click', function() {
            Storage.exportAll();
        });

        document.getElementById('clearDataBtn').addEventListener('click', function() {
            if (confirm('This will delete all saved papers, annotations, and chat history. Continue?')) {
                Storage.clearAll();
                Storage.updateSavedCount();
                Annotations.refresh();
                alert('All data cleared.');
            }
        });
    },

    checkApiStatus: function() {
        let statusEl = document.getElementById('apiStatus');
        let dot = statusEl.querySelector('.status-dot');
        let text = statusEl.querySelector('span:last-child');

        if (Config.isConfigured()) {
            dot.className = 'status-dot online';
            text.textContent = 'API: Connected';
        } else {
            dot.className = 'status-dot offline';
            text.textContent = 'API: Not Connected';
        }
    }
};

document.addEventListener('DOMContentLoaded', function() {
    App.init();
});
