"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServerTransport = void 0;
const router_1 = require("../router");
class ServerTransport {
    constructor() {
        this.routers = [];
    }
    addRouter(router) {
        this.routers.push(router);
    }
    removeRouter(router) {
        this.routers = this.routers.filter((r) => r !== router);
    }
    async start() {
        console.warn("Transport must implement start()"); // tslint:disable-line
        throw new Error("Transport missing start implementation");
    }
    async stop() {
        console.warn("Transport must implement stop()"); // tslint:disable-line
        throw new Error("Transport missing stop implementation");
    }
    async routerHandler({ id, method, params }) {
        if (this.routers.length === 0) {
            console.warn("transport method called without a router configured."); // tslint:disable-line
            throw new Error("No router configured");
        }
        const routerForMethod = this.routers.find((r) => r.isMethodImplemented(method));
        const res = {
            id,
            jsonrpc: "2.0",
        };
        if (routerForMethod === undefined) {
            // method not found in any of the routers.
            return {
                ...res,
                ...router_1.Router.methodNotFoundHandler(method)
            };
        }
        else {
            return {
                ...res,
                result: await routerForMethod.methods[method](params)
            };
        }
    }
}
exports.ServerTransport = ServerTransport;
exports.default = ServerTransport;
