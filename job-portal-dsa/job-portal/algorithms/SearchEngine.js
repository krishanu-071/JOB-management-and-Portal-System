class SearchEngine {
    constructor() {
        this.trie = new Map();
    }

    buildTrie(jobs) {
        jobs.forEach(job => {
            // Tokenize fields into individual words so we index every word (not just the whole string)
            this.tokenize(job.title).forEach(w => this.insertWord(w, job.id));
            this.tokenize(job.company).forEach(w => this.insertWord(w, job.id));
            this.tokenize(job.category).forEach(w => this.insertWord(w, job.id));
            // Also index description and requirements so queries like "React" match
            this.tokenize(job.description).forEach(w => this.insertWord(w, job.id));
            if (Array.isArray(job.requirements)) {
                job.requirements.forEach(req => {
                    this.tokenize(req).forEach(w => this.insertWord(w, job.id));
                });
            }
        });
    }

    // Split text into words (alphanumeric), return lower-cased words
    tokenize(text) {
        if (!text) return [];
        const matches = String(text).toLowerCase().match(/\b\w+\b/g);
        return matches || [];
    }

    insertWord(word, jobId) {
        if (!word) return;
        let node = this.trie;
        // Walk each character; store the jobId at every node so prefix searches work
        for (const char of word) {
            if (!node.has(char)) {
                node.set(char, new Map());
            }
            node = node.get(char);
            if (!node.has('jobs')) {
                node.set('jobs', new Set());
            }
            node.get('jobs').add(jobId);
        }
    }

    search(query) {

        const results = new Set();
        if (!query) return [];
        const words = String(query).toLowerCase().split(/\s+/).filter(Boolean);
        words.forEach(word => {
            let node = this.trie;
            let found = true;
            for (const char of word) {
                if (!node.has(char)) { found = false; break; }
                node = node.get(char);
            }
            if (!found || !node) return;
            if (node.has('jobs')) {
                node.get('jobs').forEach(jobId => results.add(jobId));
            }
        });
        
        return Array.from(results);
    }

    /**
     * Return a plain-object snapshot of the trie for inspection.
     * Options:
     *  - maxDepth (number) how deep to traverse (prevents huge outputs)
     *  - showJobs (boolean) whether to list job IDs or just show counts
     */
    visualizeTrie(options = {}) {
        const { maxDepth = 6, showJobs = false } = options;

        const convert = (node, depth) => {
            if (!(node instanceof Map)) return null;
            if (depth > maxDepth) return { "...": "maxDepth" };

            const obj = {};
            for (const [key, value] of node.entries()) {
                if (key === 'jobs') {
                    if (value instanceof Set) {
                        obj.jobs = showJobs ? Array.from(value) : { count: value.size };
                    } else {
                        obj.jobs = null;
                    }
                } else {
                    obj[key] = convert(value, depth + 1);
                }
            }

            return obj;
        };

        return convert(this.trie, 0);
    }

    /**
     * Pretty-print the trie snapshot to the console.
     * Accepts the same options as visualizeTrie.
     */
    printTrie(options = {}) {
        try {
            const snap = this.visualizeTrie(options);
            console.log(JSON.stringify(snap, null, 2));
        } catch (err) {
            console.error('Error printing trie:', err);
        }
    }

    advancedSearch(jobs, filters) {
        return jobs.filter(job => {
            if (!job.isActive) return false;
            
            if (filters.query) {
                const query = filters.query.toLowerCase();
                const reqs = Array.isArray(job.requirements) ? job.requirements.join(' ') : '';
                const searchableText = `${job.title} ${job.company} ${job.description} ${job.category} ${reqs}`.toLowerCase();
                if (!searchableText.includes(query)) return false;
            }

            if (filters.location) {
                const jobLoc = job.location ? job.location.toLowerCase() : '';
                if (!jobLoc.includes(filters.location.toLowerCase())) return false;
            }

            // Filter by skills: supports comma-separated string or array.
            if (filters.skills) {
                const requested = Array.isArray(filters.skills)
                    ? filters.skills.map(s => String(s).toLowerCase().trim()).filter(Boolean)
                    : String(filters.skills).split(',').map(s => s.toLowerCase().trim()).filter(Boolean);

                if (requested.length > 0) {
                    const reqs = Array.isArray(job.requirements) ? job.requirements.map(r => String(r).toLowerCase()) : [];
                    // match-any: include job if it has at least one requested skill
                    const hasAny = requested.some(rq => reqs.includes(rq));
                    if (!hasAny) return false;
                }
            }
            
            if (filters.minSalary && job.salary < filters.minSalary) return false;
            if (filters.maxSalary && job.salary > filters.maxSalary) return false;
            
            if (filters.category && job.category.toLowerCase() !== filters.category.toLowerCase()) return false;
            
            return true;
        });
    }
}

export default SearchEngine;