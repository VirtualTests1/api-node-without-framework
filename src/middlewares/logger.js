import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logsDir = path.join(__dirname, "../../logs");
const accessLogPath = path.join(logsDir, "access.log");
const errorLogPath = path.join(logsDir, "error.log");

// 确保日志目录存在
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

function formatLog(method, url, ip, statusCode, duration, message = "") {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] ${method} ${url} - IP: ${ip} - Status: ${statusCode} - Duration: ${duration}ms${message ? ` - ${message}` : ""}\n`;
}

function writeToFile(logPath, logEntry) {
    try {
        fs.appendFileSync(logPath, logEntry);
    } catch (error) {
        console.error("Failed to write log:", error);
    }
}

export function logger(request, response, next) {
    const { method, url } = request;
    const ip = request.socket.remoteAddress || "unknown";
    const startTime = Date.now();

    // 存储原始的 end 方法
    const originalEnd = response.end.bind(response);

    // 重写 end 方法以记录日志
    response.end = (...args) => {
        const duration = Date.now() - startTime;
        const statusCode = response.statusCode;
        const logEntry = formatLog(method, url, ip, statusCode, duration);

        // 控制台输出
        console.log(logEntry.trim());

        // 文件输出
        if (statusCode >= 400) {
            writeToFile(errorLogPath, logEntry);
        }
        writeToFile(accessLogPath, logEntry);

        // 调用原始的 end 方法
        return originalEnd(...args);
    };

    // 调用 next 函数继续处理请求
    if (typeof next === "function") {
        next();
    }
}

export function logError(error, request, response) {
    const { method, url } = request;
    const ip = request.socket.remoteAddress || "unknown";
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ERROR - ${method} ${url} - IP: ${ip} - Message: ${error.message}\nStack: ${error.stack}\n`;

    // 控制台输出
    console.error(logEntry.trim());

    // 文件输出
    writeToFile(errorLogPath, logEntry);
}
