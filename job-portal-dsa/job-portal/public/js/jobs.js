function searchJobsFromHome() {
    const query = document.getElementById('home-search').value;
    const location = document.getElementById('home-location').value;
    
    if (query || location) {
        showPage('jobs');
        document.getElementById('jobs-search').value = query;
        document.getElementById('jobs-location').value = location;
        searchJobs();
    }
}

async function searchJobs() {
    const filters = {
        query: document.getElementById('jobs-search').value,
        location: document.getElementById('jobs-location').value,
        category: document.getElementById('jobs-category').value,
        skills: document.getElementById('jobs-skills') ? document.getElementById('jobs-skills').value : '',
        minSalary: document.getElementById('jobs-min-salary').value
    };

    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
    });

    try {
        const response = await fetch(`/api/jobs?${queryParams}`);
        const data = await response.json();

        if (data.success) {
            displayJobs(data.jobs);
        } else {
            showError(data.error || 'Failed to load jobs');
        }
    } catch (error) {
        showError('Network error: ' + error.message);
    }
}

function displayJobs(jobs) {
    const container = document.getElementById('jobs-results');
    
    if (jobs.length === 0) {
        container.innerHTML = '<div class="text-center">No jobs found matching your criteria.</div>';
        return;
    }

    container.innerHTML = jobs.map(job => `
        <div class="job-card" onclick="showJobDetails(${job.id})">
            <div class="job-title">${job.title}</div>
            <div class="job-company">${job.company}</div>
            <div class="job-meta">
                <span>📍 ${job.location}</span>
                <span>💰 ₹${job.salary.toLocaleString()}</span>
                <span>📅 ${new Date(job.postedDate).toLocaleDateString()}</span>
            </div>
            <div class="job-description">${job.description.substring(0, 150)}...</div>
        </div>
    `).join('');
}

async function showJobDetails(jobId) {
    try {
        const response = await fetch('/api/jobs');
        const data = await response.json();

        if (data.success) {
            const job = data.jobs.find(j => j.id === jobId);
            if (job) {
                displayJobModal(job);
            }
        }
    } catch (error) {
        showError('Failed to load job details');
    }
}

function displayJobModal(job) {
    const modalContent = document.getElementById('job-modal-content');
    
    modalContent.innerHTML = `
        <h2>${job.title}</h2>
        <div class="job-company" style="font-size: 1.2rem; margin-bottom: 1rem;">${job.company}</div>
        
        <div style="margin-bottom: 1rem;">
            <strong>📍 Location:</strong> ${job.location}<br>
            <strong>💰 Salary:</strong> ₹${job.salary.toLocaleString()}<br>
            <strong>📅 Posted:</strong> ${new Date(job.postedDate).toLocaleDateString()}<br>
            <strong>🏷️ Category:</strong> ${job.category}
        </div>
        
        <div style="margin-bottom: 1.5rem;">
            <h3>Description</h3>
            <p>${job.description}</p>
        </div>
        
        <div style="margin-bottom: 1.5rem;">
            <h3>Requirements</h3>
            <ul>
                ${job.requirements.map(req => `<li>${req}</li>`).join('')}
            </ul>
        </div>
        
        ${getCurrentUser() && getCurrentUser().userType === 'job_seeker' ? `
            <button class="btn btn-success" onclick="applyForJob(${job.id})">Apply Now</button>
        ` : ''}
    `;
    
    openModal();
}

async function applyForJob(jobId) {
    if (!isLoggedIn()) {
        showError('Please login to apply for jobs');
        showPage('login');
        return;
    }

    const coverLetter = prompt('Enter your cover letter (optional):') || '';

    try {
        const response = await fetch('/api/apply', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                jobId: jobId,
                userId: getCurrentUser().id,
                coverLetter: coverLetter
            })
        });

        const data = await response.json();

        if (data.success) {
            showSuccess('Application submitted successfully!');
            closeModal();
            if (document.getElementById('dashboard-page').classList.contains('active')) {
                loadUserApplications();
            }
        } else {
            showError(data.error || 'Failed to submit application');
        }
    } catch (error) {
        showError('Network error: ' + error.message);
    }
}

async function loadRecommendedJobs() {
    if (!isLoggedIn()) return;

    try {
        const response = await fetch(`/api/jobs/recommendations?userId=${getCurrentUser().id}`);
        const data = await response.json();

        if (data.success) {
            displayRecommendedJobs(data.bestMatches);
        }
    } catch (error) {
        console.error('Failed to load recommendations:', error);
    }
}

function displayRecommendedJobs(recommendations) {
    const container = document.getElementById('recommended-jobs');
    
    if (!recommendations || recommendations.length === 0) {
        container.innerHTML = '<div class="text-center">No recommendations available.</div>';
        return;
    }

    container.innerHTML = recommendations.slice(0, 6).map(rec => `
        <div class="job-card" onclick="showJobDetails(${rec.job.id})">
            <div class="job-title">${rec.job.title}</div>
            <div class="job-company">${rec.job.company}</div>
            <div class="job-meta">
                <span>📍 ${rec.job.location}</span>
                <span>💰 ₹${rec.job.salary.toLocaleString()}</span>
                <span>🎯 ${(rec.score * 100).toFixed(0)}% Match</span>
            </div>
        </div>
    `).join('');
}

async function loadUserApplications() {
    if (!isLoggedIn()) return;
    const container = document.getElementById('user-applications');
    container.innerHTML = '<div class="text-center">Loading your applications...</div>';

    try {
        const resp = await fetch(`/api/applications?userId=${getCurrentUser().id}`);
        const data = await resp.json();
        if (!data.success) {
            container.innerHTML = '<div class="text-center">Failed to load applications</div>';
            return;
        }

        const apps = data.applications;
        if (!apps || apps.length === 0) {
            container.innerHTML = '<div class="text-center">You have not applied to any jobs yet.</div>';
            return;
        }

        container.innerHTML = apps.map(item => {
            const job = item.job;
            const app = item.application;
            return `
                <div class="job-card">
                    <div class="job-title">${job ? job.title : 'Job (deleted)'}</div>
                    <div class="job-company">${job ? job.company : ''}</div>
                    <div class="job-meta">
                        <span>Status: <strong>${app.status}</strong></span>
                        <span>Applied: ${new Date(app.appliedDate).toLocaleDateString()}</span>
                        ${job ? `<span>📍 ${job.location}</span>` : ''}
                    </div>
                    <div class="job-description">${job ? job.description.substring(0, 140) + '...' : ''}</div>
                </div>
            `;
        }).join('');
    } catch (err) {
        container.innerHTML = '<div class="text-center">Network error while loading applications</div>';
    }
}