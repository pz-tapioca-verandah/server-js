"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const examples_1 = __importDefault(require("@open-rpc/examples"));
const schema_utils_js_1 = require("@open-rpc/schema-utils-js");
const router_1 = require("../router");
const fs = __importStar(require("fs"));
const util_1 = require("util");
const https_1 = __importDefault(require("./https"));
const readFile = (0, util_1.promisify)(fs.readFile);
const cors_1 = __importDefault(require("cors"));
const body_parser_1 = require("body-parser");
const undici_1 = require("undici");
const connect_1 = __importDefault(require("connect"));
const agent = new undici_1.Agent({
    connect: {
        rejectUnauthorized: false,
    },
});
describe("https transport", () => {
    let transport;
    beforeAll(async () => {
        const simpleMathExample = await (0, schema_utils_js_1.parseOpenRPCDocument)(examples_1.default.simpleMath);
        const corsOptions = { origin: "*" };
        transport = new https_1.default({
            cert: await readFile(`${process.cwd()}/test-cert/server.cert`),
            key: await readFile(`${process.cwd()}/test-cert/server.key`),
            middleware: [
                (0, cors_1.default)(corsOptions),
                (0, body_parser_1.json)(),
            ],
            port: 9697,
        });
        const router = new router_1.Router(simpleMathExample, { mockMode: true });
        transport.addRouter(router);
        await transport.start();
    });
    afterAll(async () => {
        await transport.stop();
    });
    it("can start an https server that works", async () => {
        const { result } = await fetch("https://localhost:9697", {
            dispatcher: agent,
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
        const result = await fetch("https://localhost:9697", {
            dispatcher: agent,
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
    it("allows using an existing app (HTTPS)", async () => {
        const app = (0, connect_1.default)();
        const simpleMathExample = await (0, schema_utils_js_1.parseOpenRPCDocument)(examples_1.default.simpleMath);
        const transport = new https_1.default({
            cert: await readFile(`${process.cwd()}/test-cert/server.cert`),
            key: await readFile(`${process.cwd()}/test-cert/server.key`),
            middleware: [],
            port: 9701,
            app,
        });
        const router = new router_1.Router(simpleMathExample, { mockMode: true });
        transport.addRouter(router);
        try {
            await transport.start();
            const { result } = await fetch("https://localhost:9701", {
                dispatcher: agent,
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
            await transport.stop();
        }
    }, 30000);
    it("handles errors when starting the server (HTTPS)", async () => {
        const transport = new https_1.default({
            cert: await readFile(`${process.cwd()}/test-cert/server.cert`),
            key: await readFile(`${process.cwd()}/test-cert/server.key`),
            middleware: [],
            port: 9708,
        });
        const serverInstance = transport.server;
        const originalListen = serverInstance.listen.bind(serverInstance);
        serverInstance.listen = (port, cb) => {
            cb(new Error("Mock listen error"));
            return serverInstance;
        };
        await expect(transport.start()).rejects.toThrow("Mock listen error");
        serverInstance.listen = originalListen;
        // Do not call stop, since server never started
    });
    it("handles errors when stopping the server (HTTPS)", async () => {
        const transport = new https_1.default({
            cert: await readFile(`${process.cwd()}/test-cert/server.cert`),
            key: await readFile(`${process.cwd()}/test-cert/server.key`),
            middleware: [],
            port: 9709, // Using a new port to avoid conflicts
        });
        await transport.start(); // Start the server first
        const serverInstance = transport.server;
        const originalClose = serverInstance.close.bind(serverInstance);
        serverInstance.close = (cb) => {
            cb(new Error("Mock close error"));
            // REAL http2.Http2SecureServer.close() returns the server instance.
            // we need to return something that has a .close method for the promisify to work.
            // but it doesnt matter since we are testing the error case.
            return serverInstance;
        };
        await expect(transport.stop()).rejects.toThrow("Mock close error");
        serverInstance.close = originalClose; // Restore original close
        // Attempt to gracefully close the server if the mock wasn't called or test failed before mock.
        // This might not be strictly necessary if the test passes and mock is restored.
        try {
            await new Promise((resolve, reject) => {
                const s = transport.server;
                if (s && s.listening) {
                    s.close((err) => err ? reject(err) : resolve());
                }
                else {
                    resolve();
                }
            });
        }
        catch (e) {
            // ignore errors during cleanup
        }
    });
});
