import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class FileDB {
    constructor(filename) {
        this.filepath = path.join(__dirname, '../data', filename);
        this.ensureFileExists();
    }

    ensureFileExists() {
        if (!fs.existsSync(this.filepath)) {
            fs.writeFileSync(this.filepath, '[]', 'utf8');
        }
    }

    read() {
        try {
            const data = fs.readFileSync(this.filepath, 'utf8');
            return JSON.parse(data);
        } catch (error) {
            console.error(`Error reading ${this.filepath}:`, error);
            return [];
        }
    }

    write(data) {
        try {
            fs.writeFileSync(this.filepath, JSON.stringify(data, null, 2), 'utf8');
            return true;
        } catch (error) {
            console.error(`Error writing to ${this.filepath}:`, error);
            return false;
        }
    }

    // CRUD operations
    insert(item) {
        const data = this.read();
        item.id = this.generateId(data);
        data.push(item);
        this.write(data);
        return item;
    }

    find(query = {}) {
        const data = this.read();
        return data.filter(item => {
            for (let key in query) {
                if (item[key] !== query[key]) return false;
            }
            return true;
        });
    }

    findOne(query) {
        const data = this.read();
        return data.find(item => {
            for (let key in query) {
                if (item[key] !== query[key]) return false;
            }
            return true;
        });
    }

    update(id, updates) {
        const data = this.read();
        const index = data.findIndex(item => item.id === id);
        if (index !== -1) {
            data[index] = { ...data[index], ...updates };
            this.write(data);
            return data[index];
        }
        return null;
    }

    delete(id) {
        const data = this.read();
        const filteredData = data.filter(item => item.id !== id);
        this.write(filteredData);
        return filteredData.length !== data.length;
    }

    generateId(data) {
        return data.length > 0 ? Math.max(...data.map(item => item.id)) + 1 : 1;
    }
}

export default FileDB;