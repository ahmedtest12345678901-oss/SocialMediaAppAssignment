"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DBRepository = void 0;
class DBRepository {
    model;
    constructor(model) {
        this.model = model;
    }
    async create(data) {
        return this.model.create(data);
    }
    async findOne(filter, select) {
        return this.model.findOne(filter, select);
    }
    async updateOne(filter, update) {
        return this.model.updateOne(filter, update);
    }
}
exports.DBRepository = DBRepository;
