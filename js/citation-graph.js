const CitationGraph = {
    nodes: [],
    edges: [],
    canvas: null,
    ctx: null,
    dragNode: null,
    hoveredNode: null,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
    animFrame: null,

    init: function() {
        let self = this;
        this.canvas = document.getElementById('citationCanvas');
        this.ctx = this.canvas.getContext('2d');

        document.getElementById('buildGraphBtn').addEventListener('click', function() { self.buildGraph(); });

        this.canvas.addEventListener('mousemove', function(e) { self.onMouseMove(e); });
        this.canvas.addEventListener('mousedown', function(e) { self.onMouseDown(e); });
        this.canvas.addEventListener('mouseup', function() { self.onMouseUp(); });
        this.canvas.addEventListener('wheel', function(e) { self.onWheel(e); });

        window.addEventListener('resize', function() { self.resizeCanvas(); });
    },

    resizeCanvas: function() {
        let container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        if (this.nodes.length > 0) this.draw();
    },

    buildGraph: async function() {
        let query = document.getElementById('graphSearchInput').value.trim();
        if (!query) return;

        let depth = parseInt(document.getElementById('graphDepth').value);

        document.getElementById('graphLoading').style.display = 'flex';
        this.nodes = [];
        this.edges = [];

        try {
            let papers = await API.searchSemanticScholar(query, 5);
            if (papers.length === 0) {
                document.getElementById('graphLoading').style.display = 'none';
                return;
            }

            let rootPaper = papers[0];
            let nodeMap = {};

            this.addNode(nodeMap, rootPaper.semanticId, rootPaper.title, rootPaper.citationCount || 0, true);

            let rootId = rootPaper.semanticId;

            try {
                let citations = await API.getCitations(rootId);
                let limitedCitations = (citations || []).slice(0, 15);

                for (let i = 0; i < limitedCitations.length; i++) {
                    let cite = limitedCitations[i];
                    if (!cite || !cite.paperId) continue;
                    this.addNode(nodeMap, cite.paperId, cite.title || 'Unknown', cite.citationCount || 0, false);
                    this.edges.push({ source: rootId, target: cite.paperId });

                    if (depth >= 2 && i < 5) {
                        try {
                            let subCitations = await API.getCitations(cite.paperId);
                            let limitedSub = (subCitations || []).slice(0, 5);
                            limitedSub.forEach(function(sc) {
                                if (!sc || !sc.paperId) return;
                                this.addNode(nodeMap, sc.paperId, sc.title || 'Unknown', sc.citationCount || 0, false);
                                this.edges.push({ source: cite.paperId, target: sc.paperId });
                            }.bind(this));
                        } catch(e) {}
                    }
                }
            } catch(e) {}

            try {
                let refs = await API.getReferences(rootId);
                let limitedRefs = (refs || []).slice(0, 10);
                limitedRefs.forEach(function(ref) {
                    if (!ref || !ref.paperId) return;
                    this.addNode(nodeMap, ref.paperId, ref.title || 'Unknown', ref.citationCount || 0, false);
                    this.edges.push({ source: ref.paperId, target: rootId });
                }.bind(this));
            } catch(e) {}

            this.layoutGraph();
            this.resizeCanvas();
            this.startSimulation();
            this.updateStats();

        } catch(e) {
            console.error('Graph build error:', e);
        } finally {
            document.getElementById('graphLoading').style.display = 'none';
        }
    },

    addNode: function(nodeMap, id, title, citations, isRoot) {
        if (nodeMap[id]) return;
        let node = {
            id: id,
            title: title || 'Unknown',
            citations: citations || 0,
            isRoot: isRoot || false,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            radius: Math.max(6, Math.min(25, Math.sqrt(citations || 1) * 1.5))
        };
        if (isRoot) node.radius = 28;
        this.nodes.push(node);
        nodeMap[id] = node;
    },

    layoutGraph: function() {
        let layout = document.getElementById('graphLayout').value;
        let cx = (this.canvas.width || 800) / 2;
        let cy = (this.canvas.height || 500) / 2;

        if (layout === 'radial') {
            let rootNode = this.nodes.find(function(n) { return n.isRoot; });
            if (rootNode) {
                rootNode.x = cx;
                rootNode.y = cy;
            }
            let others = this.nodes.filter(function(n) { return !n.isRoot; });
            others.forEach(function(node, i) {
                let angle = (2 * Math.PI * i) / others.length;
                let r = 150 + Math.random() * 100;
                node.x = cx + Math.cos(angle) * r;
                node.y = cy + Math.sin(angle) * r;
            });
        } else {
            this.nodes.forEach(function(node) {
                node.x = cx + (Math.random() - 0.5) * 400;
                node.y = cy + (Math.random() - 0.5) * 300;
            });
        }
    },

    startSimulation: function() {
        let self = this;
        let iterations = 0;
        let maxIterations = 200;

        function simulate() {
            if (iterations >= maxIterations) {
                self.draw();
                return;
            }

            self.applyForces();
            self.draw();
            iterations++;
            self.animFrame = requestAnimationFrame(simulate);
        }
        simulate();
    },

    applyForces: function() {
        let damping = 0.92;
        let repulsion = 3000;
        let attraction = 0.005;
        let centerPull = 0.001;

        let cx = (this.canvas.width || 800) / 2;
        let cy = (this.canvas.height || 500) / 2;

        for (let i = 0; i < this.nodes.length; i++) {
            let nodeA = this.nodes[i];
            for (let j = i + 1; j < this.nodes.length; j++) {
                let nodeB = this.nodes[j];
                let dx = nodeA.x - nodeB.x;
                let dy = nodeA.y - nodeB.y;
                let dist = Math.sqrt(dx * dx + dy * dy) || 1;
                let force = repulsion / (dist * dist);

                nodeA.vx += (dx / dist) * force;
                nodeA.vy += (dy / dist) * force;
                nodeB.vx -= (dx / dist) * force;
                nodeB.vy -= (dy / dist) * force;
            }
        }

        let nodeMap = {};
        this.nodes.forEach(function(n) { nodeMap[n.id] = n; });

        this.edges.forEach(function(edge) {
            let source = nodeMap[edge.source];
            let target = nodeMap[edge.target];
            if (!source || !target) return;

            let dx = target.x - source.x;
            let dy = target.y - source.y;
            let dist = Math.sqrt(dx * dx + dy * dy) || 1;

            source.vx += dx * attraction;
            source.vy += dy * attraction;
            target.vx -= dx * attraction;
            target.vy -= dy * attraction;
        });

        this.nodes.forEach(function(node) {
            if (node === this.dragNode) return;
            node.vx += (cx - node.x) * centerPull;
            node.vy += (cy - node.y) * centerPull;
            node.vx *= damping;
            node.vy *= damping;
            node.x += node.vx;
            node.y += node.vy;
        }.bind(this));
    },

    draw: function() {
        let ctx = this.ctx;
        let w = this.canvas.width;
        let h = this.canvas.height;

        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(this.offsetX, this.offsetY);
        ctx.scale(this.scale, this.scale);

        let nodeMap = {};
        this.nodes.forEach(function(n) { nodeMap[n.id] = n; });

        ctx.strokeStyle = 'rgba(79, 134, 198, 0.15)';
        ctx.lineWidth = 1;
        this.edges.forEach(function(edge) {
            let source = nodeMap[edge.source];
            let target = nodeMap[edge.target];
            if (!source || !target) return;

            ctx.beginPath();
            ctx.moveTo(source.x, source.y);
            ctx.lineTo(target.x, target.y);
            ctx.stroke();

            let angle = Math.atan2(target.y - source.y, target.x - source.x);
            let arrowLen = 8;
            let endX = target.x - Math.cos(angle) * target.radius;
            let endY = target.y - Math.sin(angle) * target.radius;

            ctx.fillStyle = 'rgba(79, 134, 198, 0.3)';
            ctx.beginPath();
            ctx.moveTo(endX, endY);
            ctx.lineTo(endX - arrowLen * Math.cos(angle - 0.4), endY - arrowLen * Math.sin(angle - 0.4));
            ctx.lineTo(endX - arrowLen * Math.cos(angle + 0.4), endY - arrowLen * Math.sin(angle + 0.4));
            ctx.closePath();
            ctx.fill();
        });

        this.nodes.forEach(function(node) {
            ctx.beginPath();
            ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);

            if (node.isRoot) {
                ctx.fillStyle = '#4F86C6';
                ctx.shadowColor = 'rgba(79, 134, 198, 0.4)';
                ctx.shadowBlur = 12;
            } else if (node === this.hoveredNode) {
                ctx.fillStyle = '#6BA3E0';
                ctx.shadowColor = 'rgba(79, 134, 198, 0.3)';
                ctx.shadowBlur = 8;
            } else {
                ctx.fillStyle = '#A8C8E8';
                ctx.shadowBlur = 0;
            }
            ctx.fill();
            ctx.shadowBlur = 0;

            ctx.strokeStyle = node.isRoot ? '#2d6aad' : '#8FB8DE';
            ctx.lineWidth = node.isRoot ? 2 : 1;
            ctx.stroke();

            if (node.radius > 10) {
                ctx.fillStyle = node.isRoot ? '#fff' : '#1a202c';
                ctx.font = (node.isRoot ? '11' : '9') + 'px IBM Plex Sans, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                let label = (node.title || '').substring(0, 18);
                if ((node.title || '').length > 18) label += '...';
                ctx.fillText(label, node.x, node.y + node.radius + 12);
            }
        }.bind(this));

        ctx.restore();
    },

    findNodeAt: function(x, y) {
        x = (x - this.offsetX) / this.scale;
        y = (y - this.offsetY) / this.scale;

        for (let i = this.nodes.length - 1; i >= 0; i--) {
            let node = this.nodes[i];
            let dx = x - node.x;
            let dy = y - node.y;
            if (dx * dx + dy * dy <= node.radius * node.radius) return node;
        }
        return null;
    },

    onMouseMove: function(e) {
        let rect = this.canvas.getBoundingClientRect();
        let x = e.clientX - rect.left;
        let y = e.clientY - rect.top;

        if (this.dragNode) {
            this.dragNode.x = (x - this.offsetX) / this.scale;
            this.dragNode.y = (y - this.offsetY) / this.scale;
            this.draw();
            return;
        }

        let node = this.findNodeAt(x, y);
        this.hoveredNode = node;
        this.canvas.style.cursor = node ? 'pointer' : 'default';

        let tooltip = document.getElementById('graphTooltip');
        if (node) {
            tooltip.style.display = 'block';
            tooltip.style.left = (x + 15) + 'px';
            tooltip.style.top = (y - 10) + 'px';
            tooltip.innerHTML = '<strong>' + (node.title || 'Unknown').substring(0, 80) + '</strong><br>' +
                               'Citations: ' + (node.citations || 0);
        } else {
            tooltip.style.display = 'none';
        }

        this.draw();
    },

    onMouseDown: function(e) {
        let rect = this.canvas.getBoundingClientRect();
        let x = e.clientX - rect.left;
        let y = e.clientY - rect.top;
        let node = this.findNodeAt(x, y);
        if (node) this.dragNode = node;
    },

    onMouseUp: function() {
        this.dragNode = null;
    },

    onWheel: function(e) {
        e.preventDefault();
        let delta = e.deltaY > 0 ? 0.9 : 1.1;
        this.scale *= delta;
        this.scale = Math.max(0.3, Math.min(3, this.scale));
        this.draw();
    },

    updateStats: function() {
        document.getElementById('nodeCount').textContent = this.nodes.length;
        document.getElementById('edgeCount').textContent = this.edges.length;

        let clusters = this.detectClusters();
        document.getElementById('clusterCount').textContent = clusters;
    },

    detectClusters: function() {
        let visited = {};
        let clusters = 0;
        let adjacency = {};

        this.nodes.forEach(function(n) { adjacency[n.id] = []; });
        this.edges.forEach(function(e) {
            if (adjacency[e.source]) adjacency[e.source].push(e.target);
            if (adjacency[e.target]) adjacency[e.target].push(e.source);
        });

        this.nodes.forEach(function(node) {
            if (visited[node.id]) return;
            clusters++;
            let queue = [node.id];
            while (queue.length > 0) {
                let current = queue.shift();
                if (visited[current]) continue;
                visited[current] = true;
                (adjacency[current] || []).forEach(function(neighbor) {
                    if (!visited[neighbor]) queue.push(neighbor);
                });
            }
        });

        return clusters;
    }
};
