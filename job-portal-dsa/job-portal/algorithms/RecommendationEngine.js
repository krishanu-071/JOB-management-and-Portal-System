class RecommendationEngine {
    static getRecommendations(userId, applications, jobs, users, topN = 5) {
        const userApplications = applications.filter(app => app.userId === userId);
        
        if (userApplications.length === 0) {
            return this.getPopularJobs(jobs, topN);
        }

        const similarUsers = this.findSimilarUsers(userId, applications);
        
        const recommendedJobIds = new Set();
        similarUsers.forEach(similarUser => {
            const theirApplications = applications.filter(app => 
                app.userId === similarUser.userId && 
                !userApplications.some(ua => ua.jobId === app.jobId)
            );
            theirApplications.forEach(app => recommendedJobIds.add(app.jobId));
        });

        const recommendedJobs = jobs.filter(job => 
            recommendedJobIds.has(job.id) && job.isActive
        );

        return recommendedJobs.slice(0, topN);
    }

    static findSimilarUsers(userId, applications) {
        const userApplications = applications.filter(app => app.userId === userId);
        const userJobIds = new Set(userApplications.map(app => app.jobId));
        
        const userSimilarity = [];
        const otherUsers = new Set(applications.map(app => app.userId).filter(id => id !== userId));
        
        otherUsers.forEach(otherUserId => {
            const otherUserApplications = applications.filter(app => app.userId === otherUserId);
            const otherUserJobIds = new Set(otherUserApplications.map(app => app.jobId));
            
            const intersection = new Set([...userJobIds].filter(x => otherUserJobIds.has(x)));
            const union = new Set([...userJobIds, ...otherUserJobIds]);
            
            const similarity = union.size === 0 ? 0 : intersection.size / union.size;
            
            if (similarity > 0) {
                userSimilarity.push({ userId: otherUserId, similarity });
            }
        });
        
        return userSimilarity.sort((a, b) => b.similarity - a.similarity).slice(0, 5);
    }

    static getPopularJobs(jobs, topN) {
        return jobs
            .filter(job => job.isActive)
            .sort((a, b) => b.applications - a.applications)
            .slice(0, topN);
    }
}

export default RecommendationEngine;