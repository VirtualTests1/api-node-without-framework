import { buildErrorResponse, sendResponse } from "../utils/response.js";

export class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
    }
}

export function errorHandler(error, request, response) {
    console.error("Error:", error.message);
    console.error("Stack:", error.stack);

    let statusCode = 500;
    let message = "服务器内部错误";

    if (error instanceof AppError) {
        statusCode = error.statusCode;
        message = error.message;
    } else if (error.name === "SyntaxError" && error.message.includes("JSON")) {
        statusCode = 400;
        message = "请求体格式错误";
    }

    const errorResponse = buildErrorResponse(message, null);
    sendResponse(response, statusCode, errorResponse);
}
