"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const examples_1 = __importDefault(require("@open-rpc/examples"));
const schema_utils_js_1 = require("@open-rpc/schema-utils-js");
const router_1 = require("../router");
const ipc_1 = __importDefault(require("./ipc"));
const node_ipc_1 = __importDefault(require("node-ipc"));
describe("IPC transport", () => {
    let transport;
    beforeAll(async () => {
        const simpleMathExample = await (0, schema_utils_js_1.parseOpenRPCDocument)(examples_1.default.simpleMath);
        transport = new ipc_1.default({
            id: "simpleMath",
            ipv6: false,
            port: 9699,
            udp: false,
        });
        const router = new router_1.Router(simpleMathExample, { mockMode: true });
        transport.addRouter(router);
        await transport.start();
        node_ipc_1.default.config.id = "simpleMath";
        node_ipc_1.default.config.retry = 1500;
        return new Promise((resolve, reject) => {
            node_ipc_1.default.connectToNet("simpleMath", "127.0.0.1", 9699, () => {
                node_ipc_1.default.of.simpleMath.on("connect", resolve);
            });
        });
    });
    afterAll(async () => {
        node_ipc_1.default.disconnect("simpleMath");
        await transport.stop();
    });
    it("can start an IPC server that works", (done) => {
        const handle = (data) => {
            node_ipc_1.default.of.simpleMath.off("message", handle);
            const { result } = JSON.parse(data);
            expect(result).toBe(4);
            done();
        };
        node_ipc_1.default.of.simpleMath.on("message", handle);
        node_ipc_1.default.of.simpleMath.emit("message", JSON.stringify({
            id: "0",
            jsonrpc: "2.0",
            method: "addition",
            params: [2, 2],
        }));
    }, 60000);
    it("works with batching", (done) => {
        const handle = (data) => {
            node_ipc_1.default.of.simpleMath.off("message", handle);
            const responses = JSON.parse(data);
            expect(responses.map((r) => r.result)).toEqual([4, 8]);
            done();
        };
        node_ipc_1.default.of.simpleMath.on("message", handle);
        node_ipc_1.default.of.simpleMath.emit("message", JSON.stringify([
            {
                id: "1",
                jsonrpc: "2.0",
                method: "addition",
                params: [2, 2],
            }, {
                id: "2",
                jsonrpc: "2.0",
                method: "addition",
                params: [4, 4],
            },
        ]));
    }, 60000);
});
