import http from "node:http";

import { json } from "./middlewares/json.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { logger } from "./middlewares/logger.js";

import { routes } from "./routes.js";

import { extractQueryParams } from "./utils/extract-query-params.js";
import { buildErrorResponse, sendResponse } from "./utils/response.js";

const server = http.createServer(async (request, response) => {
    // 应用日志中间件
    logger(request, response);

    try {
        const { method, url } = request;

        await json(request, response);

        const route = routes.find((route) => {
            return route.method === method && route.path.test(url);
        });

        if (route) {
            const routeParams = request.url.match(route.path);

            const { query, ...params } = routeParams.groups;

            request.params = params;
            request.query = query ? extractQueryParams(query) : {};

            return route.handler(request, response);
        }

        // 404 响应
        const notFoundResponse = buildErrorResponse("资源未找到", null);
        sendResponse(response, 404, notFoundResponse);
    } catch (error) {
        // 全局错误捕获
        errorHandler(error, request, response);
    }
});

// 端口配置
const DEFAULT_PORT = 3333;
const MAX_PORT_ATTEMPTS = 10; // 最多尝试 10 个端口

// 启动服务器并处理端口冲突
function startServer(port) {
    return new Promise((resolve, reject) => {
        server.once('error', (error) => {
            if (error.code === 'EADDRINUSE') {
                console.log(`⚠️  端口 ${port} 已被占用，正在尝试端口 ${port + 1}...`);
                server.removeAllListeners('error');
                server.removeAllListeners('listening');
                resolve({ success: false, nextPort: port + 1 });
            } else {
                reject(error);
            }
        });

        server.once('listening', () => {
            console.log(`✅ 服务器已启动，正在监听端口 ${port}`);
            console.log(`📍 访问地址: http://localhost:${port}`);
            resolve({ success: true, port });
        });

        server.listen(port);
    });
}

// 尝试启动服务器，支持端口自动递增
async function tryStartServer(initialPort) {
    let currentPort = initialPort;
    let attempts = 0;

    while (attempts < MAX_PORT_ATTEMPTS) {
        try {
            const result = await startServer(currentPort);
            if (result.success) {
                return;
            }
            currentPort = result.nextPort;
            attempts++;
        } catch (error) {
            console.error(`❌ 启动服务器时发生错误: ${error.message}`);
            process.exit(1);
        }
    }

    console.error(`❌ 尝试了 ${MAX_PORT_ATTEMPTS} 个端口后仍然无法启动服务器`);
    console.error(`请检查端口占用情况或使用 PORT 环境变量指定其他端口`);
    process.exit(1);
}

// 获取端口配置（支持环境变量）
const port = process.env.PORT ? parseInt(process.env.PORT) : DEFAULT_PORT;

// 启动服务器
tryStartServer(port);
