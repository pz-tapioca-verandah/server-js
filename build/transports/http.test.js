"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const examples_1 = __importDefault(require("@open-rpc/examples"));
const schema_utils_js_1 = require("@open-rpc/schema-utils-js");
const router_1 = require("../router");
const http_1 = __importDefault(require("./http"));
const connect_1 = __importDefault(require("connect"));
describe("http transport", () => {
    let transport;
    beforeAll(async () => {
        const simpleMathExample = await (0, schema_utils_js_1.parseOpenRPCDocument)(examples_1.default.simpleMath);
        transport = new http_1.default({
            middleware: [],
            port: 9696,
        });
        const router = new router_1.Router(simpleMathExample, { mockMode: true });
        transport.addRouter(router);
        await transport.start();
    });
    afterAll(async () => {
        await transport.stop();
    });
    it("can start an http server that works", async () => {
        const { result } = await fetch("http://localhost:9696", {
            body: JSON.stringify({
                id: "0",
                jsonrpc: "2.0",
                method: "addition",
                params: [2, 2],
            }),
            headers: { "Content-Type": "application/json" },
            method: "post",
        }).then((res) => res.json());
        expect(result).toBe(4);
    });
    it("works with batching", async () => {
        const result = await fetch("http://localhost:9696", {
            body: JSON.stringify([
                {
                    id: "0",
                    jsonrpc: "2.0",
                    method: "addition",
                    params: [2, 2],
                }, {
                    id: "1",
                    jsonrpc: "2.0",
                    method: "addition",
                    params: [4, 4],
                },
            ]),
            headers: { "Content-Type": "application/json" },
            method: "post",
        }).then((res) => res.json());
        const pluckedResult = result.map((r) => r.result);
        expect(pluckedResult).toEqual([4, 8]);
    });
    it("allows using an existing app", async () => {
        const app = (0, connect_1.default)();
        const simpleMathExample = await (0, schema_utils_js_1.parseOpenRPCDocument)(examples_1.default.simpleMath);
        const localTransport = new http_1.default({ middleware: [], port: 9700, app });
        const router = new router_1.Router(simpleMathExample, { mockMode: true });
        localTransport.addRouter(router);
        try {
            await localTransport.start();
            const { result } = await fetch("http://localhost:9700", {
                body: JSON.stringify({
                    id: "2",
                    jsonrpc: "2.0",
                    method: "addition",
                    params: [2, 2],
                }),
                headers: { "Content-Type": "application/json" },
                method: "post",
            }).then((res) => res.json());
            expect(result).toBe(4);
        }
        finally {
            await localTransport.stop();
        }
    }, 30000);
    it("handles errors when stopping the server", async () => {
        const errorTransport = new http_1.default({
            middleware: [],
            port: 9703,
        });
        let serverInstance;
        let originalCloseFn = null;
        try {
            await errorTransport.start();
            serverInstance = errorTransport.server;
            originalCloseFn = serverInstance.close.bind(serverInstance);
            const mockError = new Error("Mock close error");
            serverInstance.close = (callback) => {
                callback(mockError);
                originalCloseFn === null || originalCloseFn === void 0 ? void 0 : originalCloseFn((_err) => { });
            };
            await expect(errorTransport.stop()).rejects.toThrow("Mock close error");
        }
        finally {
            if (serverInstance && serverInstance.listening) {
                // Restore original close method before attempting to stop for cleanup
                if (originalCloseFn) {
                    serverInstance.close = originalCloseFn;
                }
                try {
                    await errorTransport.stop(); // Attempt to stop for cleanup
                }
                catch (cleanupError) {
                    // Ignore cleanup errors if the main test assertion passed/failed as expected
                    console.warn("Error during test server cleanup (port 9703):", cleanupError);
                }
            }
        }
    });
    it("handles errors when starting the server", async () => {
        const errorTransport = new http_1.default({
            middleware: [],
            port: 9707,
        });
        const serverInstance = errorTransport.server;
        const originalListen = serverInstance.listen.bind(serverInstance);
        serverInstance.listen = (port, cb) => {
            cb(new Error("Mock listen error"));
            return serverInstance;
        };
        await expect(errorTransport.start()).rejects.toThrow("Mock listen error");
        serverInstance.listen = originalListen;
        // Do not call stop, since server never started
    });
});
