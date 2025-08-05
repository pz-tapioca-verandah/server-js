/// <reference types="node" />
import cors from "cors";
import { HandleFunction, Server as ConnectApp } from "connect";
import { SecureServerOptions } from "http2";
import ServerTransport from "./server-transport";
export interface WebSocketServerTransportOptions extends SecureServerOptions {
    middleware: HandleFunction[];
    port: number;
    cors?: cors.CorsOptions;
    allowHTTP1?: boolean;
    app?: ConnectApp;
    timeout?: number;
}
export default class WebSocketServerTransport extends ServerTransport {
    private options;
    private static defaultCorsOptions;
    private server;
    private wss;
    constructor(options: WebSocketServerTransportOptions);
    start(): Promise<void>;
    stop(): Promise<void>;
    private webSocketRouterHandler;
}
