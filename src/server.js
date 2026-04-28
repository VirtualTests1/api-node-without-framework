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

server.listen(3333);
