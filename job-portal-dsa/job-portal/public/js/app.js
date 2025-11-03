document.addEventListener('DOMContentLoaded', function() {
    console.log('JobPortal initialized');
    
    const savedUser = localStorage.getItem('currentUser');
    console.log('savedUser ---->', savedUser);
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showDashboard();
    }

    if (document.getElementById('jobs-page').classList.contains('active')) {
        searchJobs();
    }
});

const originalShowDashboard = showDashboard;
showDashboard = function() {
    if (currentUser) {
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
    originalShowDashboard();
};

const originalLogout = logout;
logout = function() {
    localStorage.removeItem('currentUser');
    originalLogout();
};

window.onclick = function(event) {
    const modal = document.getElementById('job-modal');
    if (event.target === modal) {
        closeModal();
    }
};