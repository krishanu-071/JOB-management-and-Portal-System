let editingJobId = null;

async function displayEmployerJobs(jobs) {
    const container = document.getElementById('employer-jobs-list');
    if (!jobs || jobs.length === 0) {
        container.innerHTML = '<div class="text-center">No jobs found.</div>';
        return;
    }

    container.innerHTML = jobs.map(job => `
        <div class="job-card-employer" id="emp-job-${job.id}">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <div class="job-title">${job.title}</div>
                    <div class="job-company">${job.company}</div>
                </div>
                <div>
                    <button class="btn btn-outline" onclick='populateEditForm(${JSON.stringify(job)})'>Edit</button>
                    <button class="btn btn-danger" onclick="deleteJobFromCard(${job.id})">Delete</button>
                </div>
            </div>
            <div class="job-meta">📍 ${job.location} • 💰 ₹${job.salary.toLocaleString()}</div>
            <div class="job-description">${(job.description || '').substring(0, 120)}...</div>
            <div class="applicants-section">
                <h4>Applicants (${(job.applicants || []).length})</h4>
                <div class="applicants-list">
                    ${(job.applicants || []).map(a => `
                        <div class="applicant-card">
                            <div><strong>${a.user ? a.user.name : 'Unknown'}</strong> (${a.user ? a.user.email : ''})</div>
                            <div>Status: ${a.application.status}</div>
                            <div style="margin-top:6px;">
                                <button class="btn btn-outline" onclick='showApplicantInline(${JSON.stringify(a.user || {})})'>View Profile</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `).join('');
}

// Show applicant details inline (no server call)
function showApplicantInline(user) {
    if (!user || !user.name) return showError('Applicant details not available');
    const skills = Array.isArray(user.skills) ? user.skills.join(', ') : (user.skills || '');
    alert(`Name: ${user.name}\nEmail: ${user.email || ''}\nSkills: ${skills}`);
}

function populateEditForm(job) {
    if (!job || !job.id) return showError('Job data not available');
    editingJobId = job.id;
    document.getElementById('post-title').value = job.title || '';
    document.getElementById('post-company').value = job.company || '';
    document.getElementById('post-location').value = job.location || '';
    document.getElementById('post-category').value = job.category || '';
    document.getElementById('post-salary').value = job.salary || '';
    document.getElementById('post-requirements').value = Array.isArray(job.requirements) ? job.requirements.join(', ') : (job.requirements || '');
    document.getElementById('post-description').value = job.description || '';
    // Update button text to indicate editing
    const btn = document.getElementById('post-job-button');
    if (btn) btn.textContent = 'Save Changes';
    // Update modal title and open modal
    const titleEl = document.getElementById('job-post-modal-title');
    if (titleEl) titleEl.textContent = 'Edit Job';
    const modal = document.getElementById('job-post-modal');
    if (modal) modal.style.display = 'block';
}

async function deleteJobFromCard(jobId) {
    if (!confirm('Delete this job posting? This action cannot be undone.')) return;
    if (!getCurrentUser() || getCurrentUser().userType !== 'employer') return showError('Only employers can delete jobs');
    try {
        const resp = await fetch('/api/jobs/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jobId, employerId: getCurrentUser().id })
        });
        const data = await resp.json();
        if (data.success) {
            showSuccess('Job deleted');
            if (typeof loadEmployerDashboard === 'function') loadEmployerDashboard();
        } else {
            showError(data.error || 'Failed to delete job');
        }
    } catch (err) {
        showError('Network error');
    }
}

function openJobPostModal() {
    editingJobId = null;
    // clear fields
    document.getElementById('post-title').value = '';
    document.getElementById('post-company').value = '';
    document.getElementById('post-location').value = '';
    document.getElementById('post-category').value = '';
    document.getElementById('post-salary').value = '';
    document.getElementById('post-requirements').value = '';
    document.getElementById('post-description').value = '';
    const titleEl = document.getElementById('job-post-modal-title');
    if (titleEl) titleEl.textContent = 'New Job Post';
    const btn = document.getElementById('post-job-button'); if (btn) btn.textContent = 'Post Job';
    const modal = document.getElementById('job-post-modal');
    if (modal) modal.style.display = 'block';
}

function closeJobPostModal() {
    const modal = document.getElementById('job-post-modal');
    if (modal) modal.style.display = 'none';
}

// Post a new job from the employer UI (or update if editing)
async function postJobFromForm() {
    const title = document.getElementById('post-title').value.trim();
    const company = document.getElementById('post-company').value.trim();
    const location = document.getElementById('post-location').value.trim();
    const category = document.getElementById('post-category').value;
    const salaryVal = document.getElementById('post-salary').value;
    const salary = salaryVal ? parseInt(salaryVal, 10) : 0;
    const requirements = document.getElementById('post-requirements').value.split(',').map(s => s.trim()).filter(Boolean);
    const description = document.getElementById('post-description').value.trim();

    if (!title || !company) return showError('Title and company are required');
    if (!getCurrentUser() || getCurrentUser().userType !== 'employer') return showError('Only employers can post jobs');

    const body = {
        title,
        company,
        description,
        requirements,
        location,
        salary,
        category,
        employerId: getCurrentUser().id
    };

    try {
        if (editingJobId) {
            // Update existing job
            const resp = await fetch('/api/jobs/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ jobId: editingJobId, employerId: getCurrentUser().id, updates: body })
            });
            const data = await resp.json();
            if (data.success) {
                showSuccess('Job updated successfully');
                editingJobId = null;
                const btn = document.getElementById('post-job-button'); if (btn) btn.textContent = 'Post Job';
            } else {
                showError(data.error || 'Failed to update job');
                return;
            }
        } else {
            const resp = await fetch('/api/jobs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const data = await resp.json();
            if (data.success) {
                showSuccess('Job posted successfully');
            } else {
                showError(data.error || 'Failed to post job');
                return;
            }
        }
        // clear form
        document.getElementById('post-title').value = '';
        document.getElementById('post-company').value = '';
        document.getElementById('post-location').value = '';
        document.getElementById('post-category').value = '';
        document.getElementById('post-salary').value = '';
        document.getElementById('post-requirements').value = '';
        document.getElementById('post-description').value = '';
        // refresh list
        if (typeof loadEmployerDashboard === 'function') loadEmployerDashboard();
    } catch (err) {
        showError('Network error');
    }
}
 
