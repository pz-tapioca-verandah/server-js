"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
/* eslint-disable @typescript-eslint/no-var-requires */
const server_1 = __importDefault(require("./server"));
const server_transport_1 = require("./transports/server-transport");
// Create test classes we'll use directly
class TestRouter {
    constructor() {
        this.isMethodImplemented = jest.fn();
        this.call = jest.fn();
    }
}
class TestTransport extends server_transport_1.ServerTransport {
    constructor(options = {}) {
        super();
        this.start = jest.fn().mockResolvedValue(undefined);
        this.stop = jest.fn().mockResolvedValue(undefined);
        this.options = options;
    }
}
// Create factory functions to use in tests
const createTestRouter = () => new TestRouter();
const createTestTransport = (options = {}) => new TestTransport(options);
// Mock MethodCallValidator
jest.mock('@open-rpc/schema-utils-js', () => ({
    MethodCallValidator: jest.fn().mockImplementation(() => ({
        validate: jest.fn(),
    })),
}));
describe('Server', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, 'log').mockImplementation(() => { });
    });
    it('initializes without routers or transports when no options provided', () => {
        const server = new server_1.default({ openrpcDocument: {} });
        expect(server.routers).toHaveLength(0);
        expect(server.transports).toHaveLength(0);
    });
    it('adds router when constructed with methodMapping', () => {
        // Mock Router constructor
        const originalRouter = require('./router').Router;
        const mockRouter = createTestRouter();
        require('./router').Router = jest.fn().mockReturnValue(mockRouter);
        const mapping = {};
        const server = new server_1.default({ openrpcDocument: {}, methodMapping: mapping });
        // Verify Router was created with expected args
        expect(require('./router').Router).toHaveBeenCalledWith({}, mapping);
        expect(server.routers).toHaveLength(1);
        // Restore original Router
        require('./router').Router = originalRouter;
    });
    it('adds default transport when constructed with transportConfigs', () => {
        // Mock the transport factory
        const originalTransports = require('./transports').default;
        const mockTransport = createTestTransport({ port: 123 });
        require('./transports').default = {
            HTTPTransport: jest.fn().mockReturnValue(mockTransport)
        };
        // Mock the Router class to prevent it from trying to use actual MethodCallValidator
        const originalRouter = require('./router').Router;
        require('./router').Router = jest.fn().mockReturnValue(createTestRouter());
        const opts = { port: 123 };
        const server = new server_1.default({
            openrpcDocument: {},
            methodMapping: {},
            transportConfigs: [{ type: 'HTTPTransport', options: opts }],
        });
        expect(console.log).toHaveBeenCalledWith(`Adding Transport of the type HTTPTransport on port ${opts.port}`);
        expect(server.transports).toHaveLength(1);
        expect(server.transports[0]).toBe(mockTransport);
        expect(mockTransport.options).toEqual(opts);
        // Restore original modules
        require('./transports').default = originalTransports;
        require('./router').Router = originalRouter;
    });
    it('throws error on invalid transport type in addDefaultTransport', () => {
        const server = new server_1.default({ openrpcDocument: {} });
        expect(() => {
            server.addDefaultTransport('InvalidTransport', {});
        }).toThrow('The transport "InvalidTransport" is not a valid transport type.');
    });
    it('registers transport and attaches existing routers in addTransport', () => {
        const server = new server_1.default({ openrpcDocument: {} });
        // Create test data
        const router1 = createTestRouter();
        const router2 = createTestRouter();
        server.routers = [router1, router2];
        const transport = createTestTransport();
        jest.spyOn(transport, 'addRouter');
        server.addTransport(transport);
        expect(transport.addRouter).toHaveBeenCalledTimes(2);
        expect(transport.addRouter).toHaveBeenCalledWith(router1);
        expect(transport.addRouter).toHaveBeenCalledWith(router2);
        expect(server.transports).toContain(transport);
    });
    it('registers router and attaches to existing transports in addRouter', () => {
        // Mock Router constructor
        const originalRouter = require('./router').Router;
        const mockRouter = createTestRouter();
        require('./router').Router = jest.fn().mockReturnValue(mockRouter);
        const server = new server_1.default({ openrpcDocument: {} });
        // Create test data
        const transport = createTestTransport();
        jest.spyOn(transport, 'addRouter');
        server.transports = [transport];
        const router = server.addRouter({}, {});
        expect(require('./router').Router).toHaveBeenCalledWith({}, {});
        expect(transport.addRouter).toHaveBeenCalledWith(router);
        expect(server.routers).toContain(router);
        // Restore original Router
        require('./router').Router = originalRouter;
    });
    it('deregisters router and detaches from transports in removeRouter', () => {
        const server = new server_1.default({ openrpcDocument: {} });
        // Create test data
        const router = createTestRouter();
        const transport = createTestTransport();
        jest.spyOn(transport, 'removeRouter');
        server.transports = [transport];
        server.routers = [router];
        server.removeRouter(router);
        expect(server.routers).not.toContain(router);
        expect(transport.removeRouter).toHaveBeenCalledWith(router);
    });
    it('calls start on transports in start', async () => {
        const server = new server_1.default({ openrpcDocument: {} });
        // Create test data
        const transport = createTestTransport();
        server.transports = [transport];
        await server.start();
        expect(transport.start).toHaveBeenCalled();
    });
    it('calls stop on transports in stop', async () => {
        const server = new server_1.default({ openrpcDocument: {} });
        // Create test data
        const transport = createTestTransport();
        server.transports = [transport];
        await server.stop();
        expect(transport.stop).toHaveBeenCalled();
    });
});
