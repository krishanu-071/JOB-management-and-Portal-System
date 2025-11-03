import FileDB from './utils/FileDB.js';
import User from './models/User.js';
import Job from './models/Job.js';
import Application from './models/Application.js';
import JobMatcher from './algorithms/JobMatcher.js';
import SearchEngine from './algorithms/SearchEngine.js';
import RecommendationEngine from './algorithms/RecommendationEngine.js';

class JobPortal {
    constructor() {
        this.usersDB = new FileDB('users.json');
        this.jobsDB = new FileDB('jobs.json');
        this.applicationsDB = new FileDB('applications.json');
        this.searchEngine = new SearchEngine();
        
        this.initializeSearchEngine();
    }

    // Employer: get jobs posted by employer and include applicants (with user info)
    getEmployerJobsWithApplicants(employerId) {
        const jobs = this.jobsDB.find({ employerId });
        const applications = this.applicationsDB.read();
        const users = this.usersDB.read();

        return jobs.map(job => {
            const jobApplications = applications.filter(app => app.jobId === job.id);
            const applicants = jobApplications.map(app => {
                const user = users.find(u => u.id === app.userId) || null;
                return {
                    application: app,
                    user
                };
            });

            return { ...job, applicants };
        });
    }

    

    initializeSearchEngine() {
        const jobs = this.jobsDB.read();
        this.searchEngine.buildTrie(jobs);
    }

    // User Management
    registerUser(name, email, password, userType, skills = []) {
        const existingUser = this.usersDB.findOne({ email });
        if (existingUser) {
            throw new Error('User already exists');
        }

        const user = new User(name, email, password, userType, skills);
        return this.usersDB.insert(user);
    }

    loginUser(email, password) {
        return this.usersDB.findOne({ email, password });
    }

    // Update user profile fields
    updateUser(userId, updates = {}) {
        const user = this.usersDB.findOne({ id: userId });
        if (!user) throw new Error('User not found');

        const allowed = ['name', 'email', 'password', 'skills'];
        const payload = {};
        for (const key of Object.keys(updates)) {
            if (allowed.includes(key)) {
                // normalize skills if provided as comma string
                if (key === 'skills' && typeof updates[key] === 'string') {
                    payload.skills = updates[key].split(',').map(s => s.trim()).filter(Boolean);
                } else {
                    payload[key] = updates[key];
                }
            }
        }

        const updated = this.usersDB.update(userId, payload);
        return updated;
    }

    // Job Management
    postJob(jobData) {
        const job = new Job(
            jobData.title,
            jobData.company,
            jobData.description,
            jobData.requirements,
            jobData.location,
            jobData.salary,
            jobData.category,
            jobData.employerId
        );
        
        const savedJob = this.jobsDB.insert(job);
        this.initializeSearchEngine(); // Rebuild search index
        return savedJob;
    }

    // Update an existing job (only by owner employer)
    updateJob(jobId, updates = {}, employerId) {
        const job = this.jobsDB.findOne({ id: jobId });
        if (!job) throw new Error('Job not found');
        if (job.employerId !== employerId) throw new Error('Employer does not own the job');

        // Only allow certain fields to be updated
        const allowed = ['title','company','description','requirements','location','salary','category','isActive'];
        const payload = {};
        for (const key of Object.keys(updates)) {
            if (allowed.includes(key)) payload[key] = updates[key];
        }

        const updated = this.jobsDB.update(jobId, payload);
        this.initializeSearchEngine();
        return updated;
    }

    // Delete a job (only by owner employer)
    deleteJob(jobId, employerId) {
        const job = this.jobsDB.findOne({ id: jobId });
        if (!job) throw new Error('Job not found');
        if (job.employerId !== employerId) throw new Error('Employer does not own the job');

        // Remove the job
        const removed = this.jobsDB.delete(jobId);

        // Remove related applications
        const remainingApps = this.applicationsDB.read().filter(a => a.jobId !== jobId);
        this.applicationsDB.write(remainingApps);

        this.initializeSearchEngine();
        return removed;
    }

    // Job Search
    searchJobs(query, filters = {}) {
        const allJobs = this.jobsDB.read();
        
        if (query) {
            const jobIds = this.searchEngine.search(query);
            const searchedJobs = allJobs.filter(job => jobIds.includes(job.id));
            return this.searchEngine.advancedSearch(searchedJobs, filters);
        }
        
        return this.searchEngine.advancedSearch(allJobs, filters);
    }

    // Job Application
    applyForJob(jobId, userId, coverLetter = '') {
        const existingApplication = this.applicationsDB.findOne({ jobId, userId });
        if (existingApplication) {
            throw new Error('Already applied for this job');
        }

        const application = new Application(jobId, userId, coverLetter);
        this.applicationsDB.insert(application);
        
        // Update job application count
        const job = this.jobsDB.findOne({ id: jobId });
        if (job) {
            this.jobsDB.update(jobId, { applications: job.applications + 1 });
        }

        return application;
    }

    // Get applications for a user with job details
    getUserApplications(userId) {
        const applications = this.applicationsDB.read().filter(a => a.userId === userId);
        const jobs = this.jobsDB.read();

        const results = applications.map(app => {
            const job = jobs.find(j => j.id === app.jobId) || null;
            return {
                application: app,
                job
            };
        });

        // sort latest first
        results.sort((a, b) => new Date(b.application.appliedDate) - new Date(a.application.appliedDate));
        return results;
    }

    // Job Matching
    getJobRecommendations(userId) {  // Note: "Recommendations" not "Recommendations"
        const user = this.usersDB.findOne({ id: userId });
        const jobs = this.jobsDB.read();
        const applications = this.applicationsDB.read();
        const users = this.usersDB.read();

        if (user.userType !== 'job_seeker') {
            throw new Error('Only job seekers can get recommendations');
        }

        // Using multiple algorithms
        const matchedJobs = JobMatcher.findBestMatches(user, jobs);
        const collaborativeRecommendations = RecommendationEngine.getRecommendations(
            userId, applications, jobs, users
        );

        return {
            bestMatches: matchedJobs,
            recommended: collaborativeRecommendations
        };
    }

    // Analytics
    getJobStatistics(employerId) {
        const jobs = this.jobsDB.find({ employerId });
        const applications = this.applicationsDB.read();
        
        const stats = jobs.map(job => {
            const jobApplications = applications.filter(app => app.jobId === job.id);
            const statusCount = jobApplications.reduce((acc, app) => {
                acc[app.status] = (acc[app.status] || 0) + 1;
                return acc;
            }, {});

            return {
                jobTitle: job.title,
                totalApplications: jobApplications.length,
                statusBreakdown: statusCount
            };
        });

        return stats;
    }
}

export default JobPortal;