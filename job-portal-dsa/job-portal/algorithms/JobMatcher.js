class JobMatcher {
    static calculateMatchScore(jobRequirements, userSkills) {
        const requirements = new Set(jobRequirements.map(req => req.toLowerCase()));
        const skills = new Set(userSkills.map(skill => skill.toLowerCase()));
        
        const intersection = new Set([...requirements].filter(x => skills.has(x)));
        const union = new Set([...requirements, ...skills]);
        
        return union.size === 0 ? 0 : intersection.size / union.size;
    }

    static findBestMatches(user, jobs, topN = 10) {
        const matches = [];
        
        jobs.forEach(job => {
            if (job.isActive) {
                const matchScore = this.calculateMatchScore(job.requirements, user.skills);
                matches.push({ job, score: matchScore });
            }
        });
        
        return this.quickSort(matches).slice(0, topN).reverse();
    }

    static quickSort(arr) {
        if (arr.length <= 1) return arr;
        
        const pivot = arr[Math.floor(arr.length / 2)];
        const left = [];
        const right = [];
        const equal = [];
        
        for (let item of arr) {
            if (item.score < pivot.score) {
                left.push(item);
            } else if (item.score > pivot.score) {
                right.push(item);
            } else {
                equal.push(item);
            }
        }
        
        return [...this.quickSort(left), ...equal, ...this.quickSort(right)];
    }
}

export default JobMatcher;