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
const readFile = (0, util_1.promisify)(fs.readFile);
const ws_1 = __importDefault(require("ws"));
const websocket_1 = __importDefault(require("./websocket"));
const connect_1 = __importDefault(require("connect"));
describe("WebSocket transport", () => {
    it("can start an https server that works", async () => {
        expect.assertions(1);
        const simpleMathExample = await (0, schema_utils_js_1.parseOpenRPCDocument)(examples_1.default.simpleMath);
        const transport = new websocket_1.default({
            cert: await readFile(`${process.cwd()}/test-cert/server.cert`),
            key: await readFile(`${process.cwd()}/test-cert/server.key`),
            middleware: [],
            port: 9698,
        });
        const router = new router_1.Router(simpleMathExample, { mockMode: true });
        transport.addRouter(router);
        await transport.start();
        const ws = new ws_1.default("wss://localhost:9698", { rejectUnauthorized: false });
        let done;
        const handleMessage = (data) => {
            ws.off("message", handleMessage);
            void transport.stop();
            const { result } = JSON.parse(data);
            expect(result).toBe(4);
            setTimeout(done, 3500); // give ws 3.5 seconds to shutdown
        };
        const handleConnnect = () => {
            ws.off("open", handleConnnect);
            ws.on("message", handleMessage);
            ws.send(JSON.stringify({
                id: "0",
                jsonrpc: "2.0",
                method: "addition",
                params: [2, 2],
            }));
        };
        const prom = new Promise((resolve) => {
            done = resolve;
            ws.on("open", handleConnnect);
        });
        await prom;
    });
    it("can start an https server that works", async () => {
        const simpleMathExample = await (0, schema_utils_js_1.parseOpenRPCDocument)(examples_1.default.simpleMath);
        const transport = new websocket_1.default({
            middleware: [],
            port: 9698,
        });
        const router = new router_1.Router(simpleMathExample, { mockMode: true });
        transport.addRouter(router);
        await transport.start();
        const ws = new ws_1.default("ws://localhost:9698", { rejectUnauthorized: false });
        let done;
        const handleMessage = (data) => {
            ws.off("message", handleMessage);
            void transport.stop();
            const { result } = JSON.parse(data);
            expect(result).toBe(4);
            setTimeout(done, 3500); // give ws 3.5 seconds to shutdown
        };
        const handleConnnect = () => {
            ws.off("open", handleConnnect);
            ws.on("message", handleMessage);
            ws.send(JSON.stringify({
                id: "1",
                jsonrpc: "2.0",
                method: "addition",
                params: [2, 2],
            }));
        };
        await new Promise((resolve) => {
            done = resolve;
            ws.on("open", handleConnnect);
        });
    });
    it("works with batching", async () => {
        const simpleMathExample = await (0, schema_utils_js_1.parseOpenRPCDocument)(examples_1.default.simpleMath);
        const transport = new websocket_1.default({
            cert: await readFile(`${process.cwd()}/test-cert/server.cert`),
            key: await readFile(`${process.cwd()}/test-cert/server.key`),
            middleware: [],
            port: 9698,
        });
        const router = new router_1.Router(simpleMathExample, { mockMode: true });
        transport.addRouter(router);
        await transport.start();
        const ws = new ws_1.default("wss://localhost:9698", { rejectUnauthorized: false });
        let done;
        const handleMessage = (data) => {
            ws.off("message", handleMessage);
            void transport.stop();
            const result = JSON.parse(data);
            expect(result.map((r) => r.result)).toEqual([4, 8]);
            transport.removeRouter(router);
            setTimeout(done, 3500); // give ws 3.5 seconds to shutdown
        };
        const handleConnnect = () => {
            ws.off("open", handleConnnect);
            ws.on("message", handleMessage);
            ws.send(JSON.stringify([
                {
                    id: "2",
                    jsonrpc: "2.0",
                    method: "addition",
                    params: [2, 2],
                }, {
                    id: "3",
                    jsonrpc: "2.0",
                    method: "addition",
                    params: [4, 4],
                },
            ]));
        };
        await new Promise((resolve) => {
            done = resolve;
            ws.on("open", handleConnnect);
        });
    });
    it("allows using an existing app (WebSocket)", async () => {
        const app = (0, connect_1.default)();
        const simpleMathExample = await (0, schema_utils_js_1.parseOpenRPCDocument)(examples_1.default.simpleMath);
        const transport = new websocket_1.default({
            middleware: [],
            port: 9704,
            app,
        });
        const router = new router_1.Router(simpleMathExample, { mockMode: true });
        transport.addRouter(router);
        await transport.start();
        const ws = new ws_1.default("ws://localhost:9704");
        let done;
        const handleMessage = (data) => {
            ws.off("message", handleMessage);
            void transport.stop();
            const { result } = JSON.parse(data);
            expect(result).toBe(4);
            setTimeout(done, 3500); // give ws 3.5 seconds to shutdown
        };
        const handleConnnect = () => {
            ws.off("open", handleConnnect);
            ws.on("message", handleMessage);
            ws.send(JSON.stringify({
                id: "custom-app",
                jsonrpc: "2.0",
                method: "addition",
                params: [2, 2],
            }));
        };
        await new Promise((resolve) => {
            done = resolve;
            ws.on("open", handleConnnect);
        });
    }, 30000);
    it("handles errors when starting the server (WebSocket)", async () => {
        const transport = new websocket_1.default({
            middleware: [],
            port: 9705,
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
    it("handles errors when stopping the server (WebSocket)", async () => {
        const transport = new websocket_1.default({
            middleware: [],
            port: 9706,
        });
        await transport.start();
        const serverInstance = transport.server;
        const originalClose = serverInstance.close.bind(serverInstance);
        serverInstance.close = (cb) => {
            cb(new Error("Mock close error"));
        };
        await expect(transport.stop()).rejects.toThrow("Mock close error");
        serverInstance.close = originalClose;
    });
    it("properly terminates sockets in OPEN state during stop", async () => {
        // Create a transport without actually starting the server
        const transport = new websocket_1.default({
            middleware: [],
            port: 9707,
        });
        // Create a mock WebSocket.Server with the necessary properties
        const mockWss = {
            clients: new Set(),
            close: jest.fn((cb) => cb()),
            removeAllListeners: jest.fn()
        };
        // Replace the transport's WebSocket.Server with our mock
        transport.wss = mockWss;
        // Create a mock socket in OPEN state
        const mockOpenSocket = {
            close: jest.fn(),
            terminate: jest.fn(),
            OPEN: ws_1.default.OPEN,
            CLOSING: ws_1.default.CLOSING,
            readyState: ws_1.default.OPEN
        };
        // Add the mock socket to our clients collection
        mockWss.clients.add(mockOpenSocket);
        // Replace the transport's server.close with a mock implementation
        const mockServer = {
            close: jest.fn((cb) => cb())
        };
        transport.server = mockServer;
        // Call stop - this should invoke our mock implementations
        await transport.stop();
        // Verify the socket was first closed softly and then terminated
        expect(mockOpenSocket.close).toHaveBeenCalled();
        expect(mockOpenSocket.terminate).toHaveBeenCalled();
        expect(mockWss.removeAllListeners).toHaveBeenCalled();
        expect(mockWss.close).toHaveBeenCalled();
        expect(mockServer.close).toHaveBeenCalled();
    });
    it("properly terminates sockets in CLOSING state during stop", async () => {
        // Create a transport without actually starting the server
        const transport = new websocket_1.default({
            middleware: [],
            port: 9708,
        });
        // Create a mock WebSocket.Server with the necessary properties
        const mockWss = {
            clients: new Set(),
            close: jest.fn((cb) => cb()),
            removeAllListeners: jest.fn()
        };
        // Replace the transport's WebSocket.Server with our mock
        transport.wss = mockWss;
        // Create a mock socket in CLOSING state
        const mockClosingSocket = {
            close: jest.fn(),
            terminate: jest.fn(),
            OPEN: ws_1.default.OPEN,
            CLOSING: ws_1.default.CLOSING,
            readyState: ws_1.default.CLOSING
        };
        // Add the mock socket to our clients collection
        mockWss.clients.add(mockClosingSocket);
        // Replace the transport's server.close with a mock implementation
        const mockServer = {
            close: jest.fn((cb) => cb())
        };
        transport.server = mockServer;
        // Call stop - this should invoke our mock implementations
        await transport.stop();
        // Verify the socket was first closed softly and then terminated
        expect(mockClosingSocket.close).toHaveBeenCalled();
        expect(mockClosingSocket.terminate).toHaveBeenCalled();
        expect(mockWss.removeAllListeners).toHaveBeenCalled();
        expect(mockWss.close).toHaveBeenCalled();
        expect(mockServer.close).toHaveBeenCalled();
    });
    it("does not terminate sockets that are already closed", async () => {
        // Create a transport without actually starting the server
        const transport = new websocket_1.default({
            middleware: [],
            port: 9709,
        });
        // Create a mock WebSocket.Server with the necessary properties
        const mockWss = {
            clients: new Set(),
            close: jest.fn((cb) => cb()),
            removeAllListeners: jest.fn()
        };
        // Replace the transport's WebSocket.Server with our mock
        transport.wss = mockWss;
        // Create a mock socket in CLOSED state
        const mockClosedSocket = {
            close: jest.fn(),
            terminate: jest.fn(),
            OPEN: ws_1.default.OPEN,
            CLOSING: ws_1.default.CLOSING,
            CLOSED: ws_1.default.CLOSED,
            readyState: ws_1.default.CLOSED
        };
        // Add the mock socket to our clients collection
        mockWss.clients.add(mockClosedSocket);
        // Replace the transport's server.close with a mock implementation
        const mockServer = {
            close: jest.fn((cb) => cb())
        };
        transport.server = mockServer;
        // Call stop - this should invoke our mock implementations
        await transport.stop();
        // Verify close was called but terminate was not
        expect(mockClosedSocket.close).toHaveBeenCalled();
        expect(mockClosedSocket.terminate).not.toHaveBeenCalled();
        expect(mockWss.removeAllListeners).toHaveBeenCalled();
        expect(mockWss.close).toHaveBeenCalled();
        expect(mockServer.close).toHaveBeenCalled();
    });
    it("applies default timeout when none provided", () => {
        const transport = new websocket_1.default({
            middleware: [],
            port: 9710,
        });
        expect(transport.options.timeout).toBe(3000);
    });
    it("respects provided timeout", () => {
        const transport = new websocket_1.default({
            middleware: [],
            port: 9711,
            timeout: 5000,
        });
        expect(transport.options.timeout).toBe(5000);
    });
});
