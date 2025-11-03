class Job {
    constructor(title, company, description, requirements, location, salary, category, employerId) {
        this.id = null;
        this.title = title;
        this.company = company;
        this.description = description;
        this.requirements = requirements;
        this.location = location;
        this.salary = salary;
        this.category = category;
        this.employerId = employerId;
        this.postedDate = new Date();
        this.isActive = true;
        this.applications = 0;
    }
}

export default Job;