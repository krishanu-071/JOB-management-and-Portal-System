function showPage(pageName) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    const targetPage = document.getElementById(`${pageName}-page`);
    if (targetPage) {
        targetPage.classList.add('active');
    }

    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });

    if (pageName !== 'login' && pageName !== 'register') {
        const activeLink = document.querySelector(`[data-page="${pageName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }

    // Ensure page-specific data loads when navigating via UI
    try {
        if (pageName === 'dashboard' && typeof loadDashboardData === 'function') {
            loadDashboardData();
        }

        if (pageName === 'jobs' && typeof searchJobs === 'function') {
            searchJobs();
        }

        if (pageName === 'employer-dashboard' && typeof loadEmployerDashboard === 'function') {
            loadEmployerDashboard();
        }
    } catch (err) {
        // ignore errors from missing handlers
        console.warn('Error loading page data:', err && err.message);
    }
}

function openModal() {
    document.getElementById('job-modal').style.display = 'block';
}

function closeModal() {
    document.getElementById('job-modal').style.display = 'none';
}

function showLoading(element) {
    element.innerHTML = '<div class="text-center">Loading...</div>';
}

function showError(message) {
    alert('Error: ' + message);
}

function showSuccess(message) {
    alert('Success: ' + message);
}

document.addEventListener('DOMContentLoaded', function() {
    const userTypeSelect = document.getElementById('register-userType');
    const skillsGroup = document.getElementById('skills-group');

    if (userTypeSelect && skillsGroup) {
        userTypeSelect.addEventListener('change', function() {
            if (this.value === 'job_seeker') {
                skillsGroup.style.display = 'block';
            } else {
                skillsGroup.style.display = 'none';
            }
        });
    }
    
    // Wire nav links to showPage so clicking nav items navigates SPA-style
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.dataset.page;
            if (!page) return;

            // If Dashboard requires auth, redirect to login when not logged in
            if ((page === 'dashboard' || page === 'employer-dashboard') && typeof getCurrentUser === 'function' && !getCurrentUser()) {
                showPage('login');
                return;
            }

            showPage(page);
        });
    });
});