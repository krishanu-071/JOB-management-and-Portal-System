class Application {
    constructor(jobId, userId, coverLetter, status = 'pending') {
        this.id = null;
        this.jobId = jobId;
        this.userId = userId;
        this.coverLetter = coverLetter;
        this.status = status;
        this.appliedDate = new Date();
    }
}

export default Application;