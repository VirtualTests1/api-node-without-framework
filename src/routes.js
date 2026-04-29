import { randomUUID } from "node:crypto";

import { Database } from "./database/database.js";
import { buildRoutePath } from "./utils/build-route-path.js";
import { buildSuccessResponse, buildErrorResponse, sendResponse } from "./utils/response.js";
import { validateUserCreate, validateUserUpdate } from "./utils/validation.js";
import { AppError } from "./middlewares/errorHandler.js";

const database = new Database();

export const routes = [
    // 根路径 - API 欢迎信息
    {
        method: "GET",
        path: buildRoutePath("/"),
        handler: (request, response) => {
            const apiInfo = {
                name: "User Management API",
                version: "1.0.0",
                description: "用户管理 RESTful API 服务",
                endpoints: [
                    {
                        method: "GET",
                        path: "/",
                        description: "API 信息和文档"
                    },
                    {
                        method: "GET",
                        path: "/users",
                        description: "获取用户列表（支持分页、排序、模糊搜索）",
                        queryParams: ["page", "limit", "sort", "order", "keyword"]
                    },
                    {
                        method: "GET",
                        path: "/users/:id",
                        description: "根据 ID 获取单个用户信息"
                    },
                    {
                        method: "POST",
                        path: "/users",
                        description: "创建新用户",
                        requestBody: ["name", "email", "phone", "avatar", "bio"]
                    },
                    {
                        method: "PUT",
                        path: "/users/:id",
                        description: "更新用户信息",
                        requestBody: ["name", "email", "phone", "avatar", "bio"]
                    },
                    {
                        method: "DELETE",
                        path: "/users/:id",
                        description: "软删除用户（标记 isDeleted 为 true）"
                    },
                    {
                        method: "POST",
                        path: "/users/:id/restore",
                        description: "恢复已软删除的用户"
                    }
                ],
                responseFormat: {
                    success: "boolean",
                    data: "any",
                    message: "string"
                }
            };

            const successResponse = buildSuccessResponse(apiInfo, "API 服务运行正常");
            sendResponse(response, 200, successResponse);
        },
    },
    // 获取用户列表（支持分页、排序、模糊搜索）
    {
        method: "GET",
        path: buildRoutePath("/users"),
        handler: (request, response) => {
            const { keyword, sort, order, page, limit } = request.query;

            const result = database.select(
                "users",
                {
                    search: keyword,
                    sort,
                    order,
                    page,
                    limit
                }
            );

            const responseData = {
                users: result.data,
                ...(result.pagination && { pagination: result.pagination })
            };

            const successResponse = buildSuccessResponse(responseData, "获取用户列表成功");
            sendResponse(response, 200, successResponse);
        },
    },
    // 根据ID获取单个用户
    {
        method: "GET",
        path: buildRoutePath("/users/:id"),
        handler: (request, response) => {
            const { id } = request.params;

            const user = database.selectById("users", id);

            if (!user || user.isDeleted) {
                const errorResponse = buildErrorResponse("用户不存在", null);
                return sendResponse(response, 404, errorResponse);
            }

            const successResponse = buildSuccessResponse(user, "获取用户信息成功");
            sendResponse(response, 200, successResponse);
        },
    },
    // 创建用户
    {
        method: "POST",
        path: buildRoutePath("/users"),
        handler: (request, response) => {
            const { name, email, phone, avatar, bio } = request.body || {};

            // 验证请求体
            const validation = validateUserCreate({ name, email });
            if (!validation.isValid) {
                const errorResponse = buildErrorResponse(validation.errors.join(", "), null);
                return sendResponse(response, 400, errorResponse);
            }

            const user = {
                id: randomUUID(),
                name,
                email,
                phone: phone || null,
                avatar: avatar || null,
                bio: bio || null,
                isDeleted: false,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                deletedAt: null
            };

            database.insert("users", user);

            const successResponse = buildSuccessResponse(user, "用户创建成功");
            sendResponse(response, 201, successResponse);
        },
    },
    // 更新用户
    {
        method: "PUT",
        path: buildRoutePath("/users/:id"),
        handler: (request, response) => {
            const { id } = request.params;
            const { name, email, phone, avatar, bio } = request.body || {};

            // 验证请求体
            const validation = validateUserUpdate({ name, email });
            if (!validation.isValid) {
                const errorResponse = buildErrorResponse(validation.errors.join(", "), null);
                return sendResponse(response, 400, errorResponse);
            }

            // 检查用户是否存在
            const existingUser = database.selectById("users", id);
            if (!existingUser || existingUser.isDeleted) {
                const errorResponse = buildErrorResponse("用户不存在", null);
                return sendResponse(response, 404, errorResponse);
            }

            // 构建更新数据
            const updateData = {
                updatedAt: new Date().toISOString()
            };

            if (name !== undefined) updateData.name = name;
            if (email !== undefined) updateData.email = email;
            if (phone !== undefined) updateData.phone = phone;
            if (avatar !== undefined) updateData.avatar = avatar;
            if (bio !== undefined) updateData.bio = bio;

            const updatedUser = database.update("users", id, updateData);

            const successResponse = buildSuccessResponse(updatedUser, "用户更新成功");
            sendResponse(response, 200, successResponse);
        },
    },
    // 软删除用户
    {
        method: "DELETE",
        path: buildRoutePath("/users/:id"),
        handler: (request, response) => {
            const { id } = request.params;

            // 检查用户是否存在
            const existingUser = database.selectById("users", id);
            if (!existingUser) {
                const errorResponse = buildErrorResponse("用户不存在", null);
                return sendResponse(response, 404, errorResponse);
            }

            if (existingUser.isDeleted) {
                const errorResponse = buildErrorResponse("用户已被删除", null);
                return sendResponse(response, 400, errorResponse);
            }

            const deletedUser = database.softDelete("users", id);

            const successResponse = buildSuccessResponse(deletedUser, "用户删除成功");
            sendResponse(response, 200, successResponse);
        },
    },
    // 恢复软删除的用户
    {
        method: "POST",
        path: buildRoutePath("/users/:id/restore"),
        handler: (request, response) => {
            const { id } = request.params;

            // 检查用户是否存在
            const existingUser = database.selectById("users", id);
            if (!existingUser) {
                const errorResponse = buildErrorResponse("用户不存在", null);
                return sendResponse(response, 404, errorResponse);
            }

            if (!existingUser.isDeleted) {
                const errorResponse = buildErrorResponse("用户未被删除", null);
                return sendResponse(response, 400, errorResponse);
            }

            const restoredUser = database.restore("users", id);

            const successResponse = buildSuccessResponse(restoredUser, "用户恢复成功");
            sendResponse(response, 200, successResponse);
        },
    },
];
