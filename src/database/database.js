import fs from "node:fs/promises";

const databasePath = new URL("../../db.json", import.meta.url);

export class Database {
    #database = {};

    constructor() {
        fs.readFile(databasePath, "utf-8")
            .then((data) => {
                this.#database = JSON.parse(data);
            })
            .catch(() => {
                this.#persist();
            });
    }

    #persist() {
        fs.writeFile(databasePath, JSON.stringify(this.#database));
    }

    select(table, options = {}) {
        const { search, sort, order, page, limit, includeDeleted = false } = options;
        
        let data = Array.isArray(this.#database[table]) 
            ? [...this.#database[table]] 
            : [];

        // 过滤软删除的数据（默认不包含已删除的数据）
        if (!includeDeleted) {
            data = data.filter(item => !item.isDeleted);
        }

        // 模糊搜索
        if (search) {
            const searchLower = search.toLowerCase();
            data = data.filter(item => {
                // 在 name 和 email 字段中搜索
                const nameMatch = item.name?.toLowerCase().includes(searchLower);
                const emailMatch = item.email?.toLowerCase().includes(searchLower);
                const phoneMatch = item.phone?.toLowerCase().includes(searchLower);
                const bioMatch = item.bio?.toLowerCase().includes(searchLower);
                return nameMatch || emailMatch || phoneMatch || bioMatch;
            });
        }

        // 排序
        if (sort) {
            const orderDirection = order === 'desc' ? -1 : 1;
            data.sort((a, b) => {
                const aValue = a[sort];
                const bValue = b[sort];
                
                if (typeof aValue === 'string' && typeof bValue === 'string') {
                    return aValue.localeCompare(bValue) * orderDirection;
                }
                
                if (aValue < bValue) return -1 * orderDirection;
                if (aValue > bValue) return 1 * orderDirection;
                return 0;
            });
        }

        // 分页
        let total = data.length;
        let paginationInfo = null;
        
        if (page && limit) {
            const pageNum = parseInt(page);
            const limitNum = parseInt(limit);
            const startIndex = (pageNum - 1) * limitNum;
            const endIndex = startIndex + limitNum;
            
            paginationInfo = {
                page: pageNum,
                limit: limitNum,
                total,
                totalPages: Math.ceil(total / limitNum)
            };
            
            data = data.slice(startIndex, endIndex);
        }

        return {
            data,
            pagination: paginationInfo
        };
    }

    selectById(table, id) {
        const data = this.#database[table];
        if (!Array.isArray(data)) return null;
        
        const item = data.find(row => row.id === id);
        return item || null;
    }

    insert(table, data) {
        // 修复表名的问题（移除可能的逗号）
        const cleanTable = table.replace(',', '');
        
        if (Array.isArray(this.#database[cleanTable])) {
            this.#database[cleanTable].push(data);
        } else {
            this.#database[cleanTable] = [data];
        }

        this.#persist();

        return data;
    }

    update(table, id, data) {
        const rowIndex = this.#database[table].findIndex(
            (row) => row.id === id
        );

        if (rowIndex > -1) {
            // 保留原有数据，只更新指定字段
            this.#database[table][rowIndex] = { 
                ...this.#database[table][rowIndex], 
                ...data 
            };
            this.#persist();
            return this.#database[table][rowIndex];
        }
        return null;
    }

    // 软删除
    softDelete(table, id) {
        const rowIndex = this.#database[table].findIndex(
            (row) => row.id === id
        );

        if (rowIndex > -1) {
            this.#database[table][rowIndex] = {
                ...this.#database[table][rowIndex],
                isDeleted: true,
                deletedAt: new Date().toISOString()
            };
            this.#persist();
            return this.#database[table][rowIndex];
        }
        return null;
    }

    // 恢复软删除的数据
    restore(table, id) {
        const rowIndex = this.#database[table].findIndex(
            (row) => row.id === id
        );

        if (rowIndex > -1) {
            this.#database[table][rowIndex] = {
                ...this.#database[table][rowIndex],
                isDeleted: false,
                deletedAt: null
            };
            this.#persist();
            return this.#database[table][rowIndex];
        }
        return null;
    }

    // 永久删除（保持兼容性）
    delete(table, id) {
        const rowIndex = this.#database[table].findIndex(
            (row) => row.id === id
        );

        if (rowIndex > -1) {
            const deleted = this.#database[table].splice(rowIndex, 1);
            this.#persist();
            return deleted[0];
        }
        return null;
    }
}
