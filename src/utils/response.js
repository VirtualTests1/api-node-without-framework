export function buildSuccessResponse(data, message = "操作成功") {
    return {
        success: true,
        data,
        message,
    };
}

export function buildErrorResponse(message, data = null) {
    return {
        success: false,
        data,
        message,
    };
}

export function sendResponse(response, statusCode, data) {
    response.setHeader("Content-Type", "application/json");
    response.writeHead(statusCode);
    response.end(JSON.stringify(data));
}
