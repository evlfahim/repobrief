import { type IncomingMessage, type ServerResponse } from 'node:http';
export declare function createApp(repoPath?: string): import("node:http").Server<typeof IncomingMessage, typeof ServerResponse>;
