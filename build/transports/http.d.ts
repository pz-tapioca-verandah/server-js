/// <reference types="node" />
import cors from "cors";
import { HandleFunction, Server as ConnectApp } from "connect";
import { ServerOptions } from "http";
import ServerTransport from "./server-transport";
export interface HTTPServerTransportOptions extends ServerOptions {
    middleware: HandleFunction[];
    port: number;
    cors?: cors.CorsOptions;
    app?: ConnectApp;
}
export default class HTTPServerTransport extends ServerTransport {
    private static defaultCorsOptions;
    private server;
    private options;
    constructor(options: HTTPServerTransportOptions);
    start(): Promise<void>;
    stop(): Promise<void>;
    private httpRouterHandler;
}
