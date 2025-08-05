"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const router_1 = require("./router");
const examples_1 = __importDefault(require("@open-rpc/examples"));
const lodash_1 = __importDefault(require("lodash"));
const schema_utils_js_1 = require("@open-rpc/schema-utils-js");
const error_1 = require("./error");
const jsf = require("json-schema-faker"); // eslint-disable-line
const makeMethodMapping = (methods) => {
    const methodMapping = lodash_1.default.chain(methods)
        .keyBy("name")
        .mapValues((methodObject) => async (...args) => {
        const foundExample = lodash_1.default.find(methodObject.examples, ({ params }) => lodash_1.default.isMatch(lodash_1.default.map(params, "value"), args));
        if (foundExample) {
            const foundExampleResult = foundExample.result;
            return foundExampleResult.value;
        }
        else {
            const result = methodObject.result;
            return jsf.generate(result.schema);
        }
    })
        .value();
    methodMapping["test-error"] = async () => { throw new error_1.JSONRPCError("test error", 9998, { meta: "data" }); };
    methodMapping["unknown-error"] = async () => { throw new Error("unanticpated crash"); };
    return methodMapping;
};
describe("router", () => {
    Object.entries(examples_1.default).forEach(([exampleName, example]) => {
        describe(exampleName, () => {
            let parsedExample;
            beforeAll(async () => {
                parsedExample = await (0, schema_utils_js_1.parseOpenRPCDocument)(JSON.stringify(example));
                // Mock error methods used to test routing calls
                const testErrorMethod = { name: "test-error", params: [], result: { name: "test-error-result", schema: {} } };
                const unknownErrorMethod = Object.assign({}, testErrorMethod, { name: "unknown-error" });
                parsedExample.methods.push(testErrorMethod);
                parsedExample.methods.push(unknownErrorMethod);
            });
            it("is constructed with an OpenRPC document and a method mapping", () => {
                const methodMapping = makeMethodMapping(parsedExample.methods);
                expect(new router_1.Router(parsedExample, methodMapping)).toBeInstanceOf(router_1.Router);
            });
            it("it may be constructed in mock mode", () => {
                expect(new router_1.Router(parsedExample, { mockMode: true })).toBeInstanceOf(router_1.Router);
            });
            if (exampleName === "petstoreByName") {
                it("handles params by name", async () => {
                    const router = new router_1.Router(parsedExample, makeMethodMapping(parsedExample.methods));
                    const result = await router.call("list_pets", { limit: 1 });
                    expect(result).toBeDefined();
                    expect(result.result.length).toBeGreaterThan(0);
                    expect(result.result[0].name).toBe("fluffy");
                    expect(result.result[0].id).toBe(7);
                    expect(result.result[0].tag).toBe("poodle");
                });
            }
            if (exampleName === "simpleMath") {
                it("Simple math call works", async () => {
                    const router = new router_1.Router(parsedExample, makeMethodMapping(parsedExample.methods));
                    const { result } = await router.call("addition", [2, 2]);
                    expect(result).toBe(4);
                });
                it("returns not found error when using incorrect method", async () => {
                    const router = new router_1.Router(parsedExample, makeMethodMapping(parsedExample.methods));
                    const { error } = await router.call("foobar", [2, 2]);
                    expect(error.code).toBe(-32601);
                });
                it("returns param validation error when passing incorrect params", async () => {
                    const router = new router_1.Router(parsedExample, makeMethodMapping(parsedExample.methods));
                    const { error } = await router.call("addition", ["123", "321"]);
                    expect(error).toBeDefined();
                    expect(error.code).toBe(-32602);
                });
                it("returns JSONRPCError data when thrown", async () => {
                    const router = new router_1.Router(parsedExample, makeMethodMapping(parsedExample.methods));
                    const { error } = await router.call("test-error", []);
                    expect(error.code).toBe(9998);
                    expect(error.message).toBe("test error");
                });
                it("returns Unknown Error data when thrown", async () => {
                    const router = new router_1.Router(parsedExample, makeMethodMapping(parsedExample.methods));
                    const { error } = await router.call("unknown-error", []);
                    expect(error.code).toBe(6969);
                    expect(error.message).toBe("unknown error");
                });
                it("implements service discovery", async () => {
                    const router = new router_1.Router(parsedExample, makeMethodMapping(parsedExample.methods));
                    const { result } = await router.call("rpc.discover", []);
                    expect(result).toEqual(parsedExample);
                });
                it("can call rpc.discover with empty object", async () => {
                    const router = new router_1.Router(parsedExample, makeMethodMapping(parsedExample.methods));
                    const { result } = await router.call("rpc.discover", {});
                    expect(result).toEqual(parsedExample);
                });
                it("Simple math call validates params", async () => {
                    const router = new router_1.Router(parsedExample, makeMethodMapping(parsedExample.methods));
                    const { error } = await router.call("addition", ["2", 2]);
                    expect(error).toEqual({
                        code: -32602,
                        data: expect.any(Array),
                        message: "Invalid params",
                    });
                });
                it("works in mock mode with valid examplePairing params", async () => {
                    const router = new router_1.Router(parsedExample, { mockMode: true });
                    const { result } = await router.call("addition", [2, 2]);
                    expect(result).toBe(4);
                });
                it("works in mock mode with valid examplePairing params with by-name", async () => {
                    const router = new router_1.Router(parsedExample, { mockMode: true });
                    const { result } = await router.call("addition", { a: 2, b: 2 });
                    expect(result).toBe(4);
                });
                it("works in mock mode with unknown params", async () => {
                    const router = new router_1.Router(parsedExample, { mockMode: true });
                    const { result } = await router.call("addition", [6, 2]);
                    expect(typeof result).toBe("number");
                });
            }
        });
    });
});
