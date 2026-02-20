const QnA = {
    conversationHistory: [],

    init: function() {
        let self = this;
        document.getElementById('sendChatBtn').addEventListener('click', function() { self.sendMessage(); });
        document.getElementById('chatInput').addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                self.sendMessage();
            }
        });

        this.loadHistory();
    },

    loadHistory: function() {
        let history = Storage.getChatHistory();
        let container = document.getElementById('chatMessages');

        history.forEach(function(msg) {
            this.appendMessage(msg.role, msg.content, false);
        }.bind(this));

        this.conversationHistory = history.map(function(msg) {
            return { role: msg.role, content: msg.content };
        });
    },

    sendMessage: async function() {
        let input = document.getElementById('chatInput');
        let message = input.value.trim();
        if (!message) return;

        if (!Config.isConfigured()) {
            this.appendMessage('assistant', 'Please configure your Groq API key in Settings to use the Q&A feature.', true);
            return;
        }

        input.value = '';
        this.appendMessage('user', message, true);

        let savedPapers = Storage.getSavedPapers();
        let recentSearch = Search.currentResults || [];

        let contextPapers = savedPapers.concat(recentSearch).slice(0, 10);
        let paperContext = '';
        if (contextPapers.length > 0) {
            paperContext = '\n\nContext - Papers the user has been looking at:\n';
            contextPapers.forEach(function(p) {
                paperContext += '- ' + p.title + ' (' + (p.published || 'N/A') + '): ' +
                    (p.abstract || '').substring(0, 200) + '\n';
            });
        }

        let systemPrompt = 'You are SciLit Explorer\'s Research Q&A assistant. You help researchers understand papers, ' +
            'synthesize findings, explain methodologies, and identify connections in scientific literature. ' +
            'Be precise, cite specific papers when relevant, and provide evidence-based answers. ' +
            'If asked about papers in the context, reference them specifically.' + paperContext;

        this.conversationHistory.push({ role: 'user', content: message });

        let messages = [{ role: 'system', content: systemPrompt }];
        let recentHistory = this.conversationHistory.slice(-10);
        messages = messages.concat(recentHistory);

        let loadingDiv = this.appendMessage('assistant', '<div class="summary-loading"><div class="mini-spinner"></div>Thinking...</div>', false);

        try {
            let response = await API.queryGroq(messages, 0.4);
            loadingDiv.querySelector('.msg-content').innerHTML = this.formatResponse(response);

            this.conversationHistory.push({ role: 'assistant', content: response });
            Storage.addChatMessage('user', message);
            Storage.addChatMessage('assistant', response);

        } catch(e) {
            loadingDiv.querySelector('.msg-content').innerHTML =
                '<em>Error: ' + e.message + '</em>';
        }

        let chatContainer = document.getElementById('chatMessages');
        chatContainer.scrollTop = chatContainer.scrollHeight;
    },

    appendMessage: function(role, content, isNew) {
        let container = document.getElementById('chatMessages');
        let msgDiv = document.createElement('div');
        msgDiv.className = 'chat-msg ' + role;

        let contentDiv = document.createElement('div');
        contentDiv.className = 'msg-content';

        if (role === 'user') {
            contentDiv.textContent = content;
        } else {
            contentDiv.innerHTML = this.formatResponse(content);
        }

        msgDiv.appendChild(contentDiv);
        container.appendChild(msgDiv);

        if (isNew) {
            container.scrollTop = container.scrollHeight;
        }

        return msgDiv;
    },

    formatResponse: function(text) {
        if (!text) return '';
        let html = text;
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
        html = html.replace(/`(.+?)`/g, '<code style="background:#f0f0f0;padding:1px 4px;border-radius:3px;font-family:var(--mono);">$1</code>');
        html = html.replace(/\n\n/g, '</p><p>');
        html = html.replace(/\n/g, '<br>');
        return '<p>' + html + '</p>';
    }
};
