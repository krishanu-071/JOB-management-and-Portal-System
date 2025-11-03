let currentUser = null;

async function handleRegister(event) {
    event.preventDefault();
    
    const formData = {
        name: document.getElementById('register-name').value,
        email: document.getElementById('register-email').value,
        password: document.getElementById('register-password').value,
        userType: document.getElementById('register-userType').value,
        skills: document.getElementById('register-skills').value.split(',').map(skill => skill.trim()).filter(skill => skill)
    };

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (data.success) {
            currentUser = data.user;
            showSuccess('Account created successfully!');
            postLoginRedirect();
        } else {
            showError(data.error || 'Registration failed');
        }
    } catch (error) {
        showError('Network error: ' + error.message);
    }
}

async function handleLogin(event) {
    event.preventDefault();
    
    const formData = {
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-password').value
    };

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();
        console.log('Login response data ---->', data);

        if (data.success) {
            currentUser = data.user;
            showSuccess('Login successful!');
            postLoginRedirect();
        } else {
            showError(data.error || 'Login failed');
        }
    } catch (error) {
        showError('Network error: ' + error.message);
    }
}

function showDashboard() {
    // set user name in dashboard header if present
    const userNameEl = document.getElementById('user-name');
    if (userNameEl) userNameEl.textContent = currentUser.name;
    // show user in navbar
    const navUser = document.getElementById('nav-user');
    if (navUser) { navUser.textContent = currentUser.name; navUser.style.display = ''; }

    // Show dashboard page and load widgets for job seekers
    if (currentUser.userType === 'employer') {
        const empLink = document.querySelector('[data-page="employer-dashboard"]');
        if (empLink) empLink.style.display = '';
        showPage('employer-dashboard');
        loadEmployerDashboard();
    } else {
        showPage('dashboard');
        loadDashboardData();
    }

    // show Dashboard nav link for job seekers
    const dashLink = document.querySelector('[data-page="dashboard"]');
    if (dashLink) dashLink.style.display = '';

    // update navbar/auth UI
    updateAuthUI();
}

// Called immediately after login/register to send user to the best initial page
function postLoginRedirect() {
    if (!currentUser) return;
    // Employers should see employer dashboard
    if (currentUser.userType === 'employer') {
        showDashboard();
        // also show employer nav link
        const empLink = document.querySelector('[data-page="employer-dashboard"]');
        if (empLink) empLink.style.display = '';
        return;
    }

    // Job seekers: use showDashboard to ensure header/nav are updated and widgets load
    showDashboard();
    // Also trigger a search to populate jobs area
    try { searchJobs(); } catch (e) { /* ignore if not available */ }
}

async function loadDashboardData() {
    if (currentUser.userType === 'job_seeker') {
        await loadRecommendedJobs();
        await loadUserApplications();
    }
}

// Load employer-specific dashboard data
async function loadEmployerDashboard() {
    if (!currentUser || currentUser.userType !== 'employer') return;

    try {
        const resp = await fetch(`/api/employer/jobs?employerId=${currentUser.id}`);
        const data = await resp.json();
        if (data.success) {
            displayEmployerJobs(data.jobs);
        } else {
            document.getElementById('employer-jobs-list').innerHTML = '<div class="text-center">Failed to load jobs</div>';
        }
    } catch (err) {
        document.getElementById('employer-jobs-list').innerHTML = '<div class="text-center">Network error</div>';
    }
}

function logout() {
    currentUser = null;
    showPage('home');
    document.getElementById('login-form').reset();
    document.getElementById('register-form').reset();
    // show auth buttons again
    const authButtons = document.querySelector('.auth-buttons');
    if (authButtons) authButtons.style.display = '';
    // hide employer nav link
    const empLink = document.querySelector('[data-page="employer-dashboard"]');
    if (empLink) empLink.style.display = 'none';
    // hide nav user
    const navUser = document.getElementById('nav-user');
    if (navUser) navUser.style.display = 'none';
    // update navbar/auth UI
    updateAuthUI();
}

// Centralize navbar/auth visibility updates
function updateAuthUI() {
    const authButtons = document.querySelector('.auth-buttons');
    const navUser = document.getElementById('nav-user');
    const navLogout = document.getElementById('nav-logout');
    const dashLink = document.querySelector('[data-page="dashboard"]');
    const empLink = document.querySelector('[data-page="employer-dashboard"]');
    const jobsLink = document.querySelector('[data-page="jobs"]');
    const homeLink = document.querySelector('[data-page="home"]');

    if (currentUser) {
        if (authButtons) authButtons.style.display = 'none';
        if (navUser) { navUser.textContent = currentUser.name; navUser.style.display = ''; }
        const navEdit = document.getElementById('nav-edit-profile');
        if (navEdit) navEdit.style.display = '';
        if (navLogout) navLogout.style.display = '';
        // Show/hide links depending on userType
        if (currentUser.userType === 'employer') {
            if (jobsLink) jobsLink.style.display = 'none';
            if (dashLink) dashLink.style.display = 'none';
            if (empLink) empLink.style.display = '';
            // Hide Home when any user is logged in (employer)
            if (homeLink) homeLink.style.display = 'none';
        } else {
            if (jobsLink) jobsLink.style.display = '';
            if (dashLink) dashLink.style.display = '';
            if (empLink) empLink.style.display = 'none';
            // Hide Home when job seeker is logged in as well
            if (homeLink) homeLink.style.display = 'none';
        }
    } else {
        if (authButtons) authButtons.style.display = '';
        if (navUser) navUser.style.display = 'none';
        const navEdit = document.getElementById('nav-edit-profile');
        if (navEdit) navEdit.style.display = 'none';
        if (navLogout) navLogout.style.display = 'none';
        if (dashLink) dashLink.style.display = 'none';
        if (empLink) empLink.style.display = 'none';
        if (jobsLink) jobsLink.style.display = '';
        // Restore Home link when logged out
        if (homeLink) homeLink.style.display = '';
    }
}

function isLoggedIn() {
    return currentUser !== null;
}

function getCurrentUser() {
    return currentUser;
}

// Profile modal controls and submit logic
function openProfileModal() {
    const modal = document.getElementById('profile-modal');
    if (!modal) return;
    populateProfileModal();
    modal.style.display = 'block';
}

function closeProfileModal() {
    const modal = document.getElementById('profile-modal');
    if (!modal) return;
    modal.style.display = 'none';
}

function populateProfileModal() {
    if (!currentUser) {
        showError('You must be logged in to edit your profile');
        return;
    }

    const nameEl = document.getElementById('profile-name');
    const emailEl = document.getElementById('profile-email');
    const passEl = document.getElementById('profile-password');
    const skillsEl = document.getElementById('profile-skills');

    if (nameEl) nameEl.value = currentUser.name || '';
    if (emailEl) emailEl.value = currentUser.email || '';
    if (passEl) passEl.value = '';
    if (skillsEl) skillsEl.value = (currentUser.skills || []).join(', ');

    // Hide skills input for employer users (skills relevant only for job seekers)
    const skillsGroup = skillsEl ? skillsEl.closest('.form-group') : null;
    if (currentUser.userType === 'employer') {
        if (skillsGroup) skillsGroup.style.display = 'none';
    } else {
        if (skillsGroup) skillsGroup.style.display = '';
    }
}

async function saveProfileChanges() {
    if (!currentUser) {
        showError('Not logged in');
        return;
    }

    const name = document.getElementById('profile-name').value.trim();
    const password = document.getElementById('profile-password').value;

    const updates = {};
    if (name) updates.name = name;
    if (password) updates.password = password;

    // Only include skills when the input is present and the user is not an employer
    const skillsEl = document.getElementById('profile-skills');
    if (skillsEl && currentUser.userType !== 'employer') {
        const skills = skillsEl.value.trim();
        updates.skills = skills;
    }

    try {
        const resp = await fetch('/api/users/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id, updates })
        });

        const data = await resp.json();
        if (data.success) {
            currentUser = data.user;
            showSuccess('Profile updated successfully');
            updateAuthUI();
            // refresh dashboard name
            const userNameEl = document.getElementById('user-name');
            if (userNameEl) userNameEl.textContent = currentUser.name;
            closeProfileModal();
        } else {
            showError(data.error || 'Failed to update profile');
        }
    } catch (err) {
        showError('Network error: ' + err.message);
    }
}