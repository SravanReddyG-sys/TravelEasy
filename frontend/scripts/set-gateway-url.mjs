import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_VERCEL_GATEWAY_URL = 'https://tattle-composure-expenses.ngrok-free.dev';
const rawUrl = (process.env.API_GATEWAY_URL || DEFAULT_VERCEL_GATEWAY_URL).trim().replace(/\/+$/, '');
const __dirname = dirname(fileURLToPath(import.meta.url));
const targetPath = resolve(__dirname, '../src/environments/environment.prod.ts');

const content = `export const environment = {\n  production: true,\n  apiGatewayUrl: ${JSON.stringify(rawUrl)}\n};\n`;
writeFileSync(targetPath, content, 'utf8');
console.log(`[set-gateway-url] Configured environment.prod.ts apiGatewayUrl=${rawUrl || '(same-origin)'}`);
