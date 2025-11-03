class User {
    constructor(name, email, password, userType, skills = []) {
        this.id = null;
        this.name = name;
        this.email = email;
        this.password = password;
        this.userType = userType;
        this.skills = skills;
        this.createdAt = new Date();
    }
}

export default User;