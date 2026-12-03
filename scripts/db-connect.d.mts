// Types for scripts/db-connect.mjs (used by tests/db-connect.test.ts).
import type { ConnectionOptions } from "node:tls";

export interface PgClientConfig { host: string; port: number; user: string; password: string; database: string; connectionTimeoutMillis: number; ssl: false | ConnectionOptions }
export function targetOf(url: string): { ref: string; host: string; local: boolean };
export function loadCa(path: string | undefined): string;
export function verifiedTls(ca: string | undefined): ConnectionOptions;
export function clientConfig(url: string, ca: string | undefined): PgClientConfig;
export function isTlsFailure(e: unknown): boolean;
export function assertVerified(client: { connection?: unknown; end(): Promise<void> }, local: boolean): Promise<void>;
