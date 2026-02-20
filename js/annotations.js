const Annotations = {
    currentPaperId: null,

    init: function() {
        this.renderPapersList();
    },

    renderPapersList: function() {
        let container = document.getElementById('annotationPapersList');
        let papers = Storage.getSavedPapers();

        if (papers.length === 0) {
            container.innerHTML = '<p style="font-size: 0.82rem; color: var(--text-muted); padding: 0.5rem;">No saved papers yet. Save papers from search results to add annotations.</p>';
            return;
        }

        container.innerHTML = '';
        let self = this;

        papers.forEach(function(paper) {
            let item = document.createElement('div');
            item.className = 'annotation-paper-item';
            if (paper.id === self.currentPaperId) item.className += ' active';

            let annotations = Storage.getAnnotations(paper.id);
            item.innerHTML = paper.title.substring(0, 60) + (paper.title.length > 60 ? '...' : '') +
                (annotations.length > 0 ? ' <span class="tag">' + annotations.length + '</span>' : '');

            item.addEventListener('click', function() {
                self.selectPaper(paper);
            });

            container.appendChild(item);
        });
    },

    selectPaper: function(paper) {
        this.currentPaperId = paper.id;
        this.renderPapersList();
        this.renderAnnotations(paper);
    },

    renderAnnotations: function(paper) {
        let container = document.getElementById('annotationEditor');
        let annotations = Storage.getAnnotations(paper.id);

        let html = '<h3 style="font-size: 1rem; margin-bottom: 0.35rem;">' + paper.title + '</h3>' +
            '<p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 1rem;">' +
            (paper.authors || []).slice(0, 3).join(', ') + ' | ' + (paper.published || '') + '</p>';

        if (annotations.length === 0) {
            html += '<p style="font-size: 0.85rem; color: var(--text-muted);">No annotations yet. Add one below.</p>';
        }

        let self = this;

        annotations.forEach(function(ann) {
            html += '<div class="annotation-entry" data-id="' + ann.id + '">' +
                '<div class="ann-header">' +
                    '<span class="ann-type">' + ann.type + '</span>' +
                    '<span class="ann-date">' + new Date(ann.timestamp).toLocaleDateString() + '</span>' +
                '</div>' +
                '<div class="ann-text">' + ann.text + '</div>' +
                '<button class="btn-outline btn-sm" style="margin-top:0.4rem; font-size: 0.72rem;" onclick="Annotations.deleteAnnotation(\'' + paper.id + '\', \'' + ann.id + '\')">Delete</button>' +
                '</div>';
        });

        html += '<div class="annotation-add">' +
            '<div style="flex:1; display:flex; flex-direction:column; gap:0.4rem;">' +
                '<select class="ann-type-select" id="annTypeSelect">' +
                    '<option value="Note">Note</option>' +
                    '<option value="Highlight">Highlight</option>' +
                    '<option value="Question">Question</option>' +
                    '<option value="Critique">Critique</option>' +
                    '<option value="Connection">Connection</option>' +
                '</select>' +
                '<textarea id="annTextInput" placeholder="Add your annotation..."></textarea>' +
            '</div>' +
            '<button class="btn-primary btn-sm" id="addAnnotationBtn" style="align-self:flex-end;">Add</button>' +
            '</div>';

        container.innerHTML = html;

        document.getElementById('addAnnotationBtn').addEventListener('click', function() {
            self.addAnnotation(paper);
        });
    },

    addAnnotation: function(paper) {
        let type = document.getElementById('annTypeSelect').value;
        let text = document.getElementById('annTextInput').value.trim();
        if (!text) return;

        Storage.addAnnotation(paper.id, { type: type, text: text });
        this.renderAnnotations(paper);
        this.renderPapersList();
    },

    deleteAnnotation: function(paperId, annotationId) {
        Storage.removeAnnotation(paperId, annotationId);
        let paper = Storage.getSavedPapers().find(function(p) { return p.id === paperId; });
        if (paper) {
            this.renderAnnotations(paper);
            this.renderPapersList();
        }
    },

    refresh: function() {
        this.renderPapersList();
        if (this.currentPaperId) {
            let paper = Storage.getSavedPapers().find(function(p) { return p.id === this.currentPaperId; }.bind(this));
            if (paper) this.renderAnnotations(paper);
        }
    }
};
