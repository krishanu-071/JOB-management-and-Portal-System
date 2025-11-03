import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JobPortal from './main.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const portal = new JobPortal();

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8'
};

class JobPortalServer {
    constructor(port = 3000) {
        this.port = port;
        this.server = http.createServer(this.handleRequest.bind(this));
    }

    handleRequest(req, res) {
        const url = new URL(req.url, `http://${req.headers.host}`);
        
        // API routes
        if (url.pathname.startsWith('/api/')) {
            this.handleApiRequest(req, res, url);
            return;
        }

        // Static file serving
        this.serveStaticFile(req, res, url);
    }

    serveStaticFile(req, res, url) {
        let filePath = url.pathname === '/' ? '/index.html' : url.pathname;
        filePath = path.join(__dirname, 'public', filePath);

        // Security: prevent directory traversal
        if (!filePath.startsWith(path.join(__dirname, 'public'))) {
            this.sendResponse(res, 403, { error: 'Forbidden' });
            return;
        }

        fs.readFile(filePath, (err, data) => {
            if (err) {
                if (err.code === 'ENOENT') {
                    // Serve index.html for SPA routing
                    const indexPath = path.join(__dirname, 'public', 'index.html');
                    fs.readFile(indexPath, (err, indexData) => {
                        if (err) {
                            this.sendResponse(res, 404, { error: 'File not found' });
                        } else {
                            this.sendResponse(res, 200, indexData.toString(), 'text/html; charset=utf-8');
                        }
                    });
                } else {
                    this.sendResponse(res, 500, { error: 'Server error' });
                }
                return;
            }

            const ext = path.extname(filePath);
            const contentType = MIME_TYPES[ext] || 'text/plain; charset=utf-8';
            this.sendResponse(res, 200, data.toString(), contentType);
        });
    }

    handleApiRequest(req, res, url) {
        // Set CORS headers
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
            res.writeHead(200);
            res.end();
            return;
        }

        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });

        req.on('end', () => {
            try {
                const data = body ? JSON.parse(body) : {};
                this.routeApiRequest(req, res, url, data);
            } catch (error) {
                this.sendResponse(res, 400, { error: 'Invalid JSON' });
            }
        });
    }

    routeApiRequest(req, res, url, data) {
        const pathname = url.pathname;

        try {
            switch (pathname) {
                case '/api/register':
                    if (req.method === 'POST') {
                        const user = portal.registerUser(
                            data.name,
                            data.email,
                            data.password,
                            data.userType,
                            data.skills || []
                        );
                        this.sendResponse(res, 201, { success: true, user });
                    } else {
                        this.sendResponse(res, 405, { error: 'Method not allowed' });
                    }
                    break;

                case '/api/login':
                    if (req.method === 'POST') {
                        const user = portal.loginUser(data.email, data.password);
                        if (user) {
                            this.sendResponse(res, 200, { success: true, user });
                        } else {
                            this.sendResponse(res, 401, { success: false, error: 'Invalid credentials' });
                        }
                    } else {
                        this.sendResponse(res, 405, { error: 'Method not allowed' });
                    }
                    break;

                case '/api/jobs':
                    if (req.method === 'GET') {
                        const filters = {
                            query: url.searchParams.get('query'),
                            location: url.searchParams.get('location'),
                            skills: url.searchParams.get('skills'),
                            minSalary: url.searchParams.get('minSalary') ? parseInt(url.searchParams.get('minSalary')) : null,
                            maxSalary: url.searchParams.get('maxSalary') ? parseInt(url.searchParams.get('maxSalary')) : null,
                            category: url.searchParams.get('category')
                        };
                        const jobs = portal.searchJobs(filters.query, filters);
                        this.sendResponse(res, 200, { success: true, jobs });
                    } else if (req.method === 'POST') {
                        const job = portal.postJob(data);
                        this.sendResponse(res, 201, { success: true, job });
                    } else {
                        this.sendResponse(res, 405, { error: 'Method not allowed' });
                    }
                    break;

                case '/api/jobs/update':
                    if (req.method === 'POST') {
                        const jobId = data.jobId;
                        const employerId = data.employerId;
                        const updates = data.updates || {};
                        const updated = portal.updateJob(jobId, updates, employerId);
                        this.sendResponse(res, 200, { success: true, job: updated });
                    } else {
                        this.sendResponse(res, 405, { error: 'Method not allowed' });
                    }
                    break;

                case '/api/jobs/delete':
                    if (req.method === 'POST') {
                        const jobId = data.jobId;
                        const employerId = data.employerId;
                        const removed = portal.deleteJob(jobId, employerId);
                        this.sendResponse(res, 200, { success: true, removed });
                    } else {
                        this.sendResponse(res, 405, { error: 'Method not allowed' });
                    }
                    break;

                case '/api/users/update':
                    if (req.method === 'POST') {
                        const userId = data.userId;
                        const updates = data.updates || {};
                        const updated = portal.updateUser(userId, updates);
                        this.sendResponse(res, 200, { success: true, user: updated });
                    } else {
                        this.sendResponse(res, 405, { error: 'Method not allowed' });
                    }
                    break;

                case '/api/employer/jobs':
                    if (req.method === 'GET') {
                        const employerId = parseInt(url.searchParams.get('employerId'));
                        if (!employerId) {
                            this.sendResponse(res, 400, { error: 'employerId is required' });
                            break;
                        }
                        const jobs = portal.getEmployerJobsWithApplicants(employerId);
                        this.sendResponse(res, 200, { success: true, jobs });
                    } else {
                        this.sendResponse(res, 405, { error: 'Method not allowed' });
                    }
                    break;

                // Candidate search and invite APIs removed

                case '/api/jobs/recommendations':
                    if (req.method === 'GET') {
                        const userId = parseInt(url.searchParams.get('userId'));
                        const recommendations = portal.getJobRecommendations(userId);
                        this.sendResponse(res, 200, { success: true, ...recommendations });
                    } else {
                        this.sendResponse(res, 405, { error: 'Method not allowed' });
                    }
                    break;

                case '/api/apply':
                    if (req.method === 'POST') {
                        const application = portal.applyForJob(data.jobId, data.userId, data.coverLetter);
                        this.sendResponse(res, 201, { success: true, application });
                    } else {
                        this.sendResponse(res, 405, { error: 'Method not allowed' });
                    }
                    break;

                case '/api/applications':
                    if (req.method === 'GET') {
                        const userId = parseInt(url.searchParams.get('userId'));
                        if (!userId) {
                            this.sendResponse(res, 400, { error: 'userId is required' });
                            break;
                        }
                        const apps = portal.getUserApplications(userId);
                        this.sendResponse(res, 200, { success: true, applications: apps });
                    } else {
                        this.sendResponse(res, 405, { error: 'Method not allowed' });
                    }
                    break;

                default:
                    this.sendResponse(res, 404, { error: 'API endpoint not found' });
            }
        } catch (error) {
            this.sendResponse(res, 400, { success: false, error: error.message });
        }
    }

    sendResponse(res, statusCode, data, contentType = 'application/json') {
        res.writeHead(statusCode, { 
            'Content-Type': contentType,
            'Access-Control-Allow-Origin': '*'
        });
        
        if (typeof data === 'object') {
            res.end(JSON.stringify(data));
        } else {
            res.end(data);
        }
    }

    start() {
        this.server.listen(this.port, () => {
            console.log(`Job Portal server running at http://localhost:${this.port}`);
            console.log(`Open your browser and navigate to http://localhost:${this.port} to use the application`);
        });
    }
}

// Start server
const server = new JobPortalServer(3000);
server.start();