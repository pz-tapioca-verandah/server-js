"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cors_1 = __importDefault(require("cors"));
const body_parser_1 = require("body-parser");
const connect_1 = __importDefault(require("connect"));
const http_1 = __importDefault(require("http"));
const server_transport_1 = __importDefault(require("./server-transport"));
class HTTPServerTransport extends server_transport_1.default {
    constructor(options) {
        super();
        const app = options.app || (0, connect_1.default)();
        const corsOptions = options.cors || HTTPServerTransport.defaultCorsOptions;
        this.options = {
            ...options,
            app,
            middleware: [
                (0, cors_1.default)(corsOptions),
                (0, body_parser_1.json)({
                    limit: "1mb",
                    type: "application/octet-stream",
                }),
                ...options.middleware,
            ],
        };
        this.options.middleware.forEach((mw) => app.use(mw));
        app.use(this.httpRouterHandler.bind(this));
        this.server = http_1.default.createServer(app);
    }
    async start() {
        return new Promise((resolve, reject) => {
            this.server.listen(this.options.port, (err) => {
                if (err)
                    return reject(err);
                resolve();
            });
        });
    }
    async stop() {
        return new Promise((resolve, reject) => {
            this.server.close((err) => {
                if (err) {
                    return reject(err);
                }
                resolve();
            });
        });
    }
    async httpRouterHandler(req, res) {
        let result = null;
        if (req.body instanceof Array) {
            result = await Promise.all(req.body.map((r) => super.routerHandler(r)));
        }
        else {
            result = await super.routerHandler(req.body);
        }
        res.setHeader("Content-Type", "application/octet-stream");
        res.end(JSON.stringify(result));
    }
}
exports.default = HTTPServerTransport;
HTTPServerTransport.defaultCorsOptions = { origin: "*" };
