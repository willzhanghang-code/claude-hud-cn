import https from 'node:https';
import http from 'node:http';
let cachedBalance = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 60_000; // 1 minute
export async function getBalance() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    const baseUrl = process.env.ANTHROPIC_BASE_URL;
    if (!apiKey || !baseUrl) {
        return null;
    }
    const now = Date.now();
    if (cachedBalance && (now - lastFetchTime) < CACHE_TTL_MS) {
        return cachedBalance;
    }
    try {
        const [subscription, usage] = await Promise.all([
            fetchJson(`${baseUrl}/v1/dashboard/billing/subscription`, apiKey),
            fetchJson(`${baseUrl}/v1/dashboard/billing/usage`, apiKey),
        ]);
        if (!subscription || !usage) {
            return cachedBalance; // return stale cache on failure
        }
        const hardLimit = Number(subscription.hard_limit_usd ?? subscription.system_hard_limit_usd ?? 0);
        const totalUsed = Number(usage.total_usage ?? 0) / 100; // API returns cents
        const remaining = Math.max(0, hardLimit - totalUsed);
        const percent = hardLimit > 0 ? Math.round((remaining / hardLimit) * 100) : 0;
        cachedBalance = {
            totalGranted: hardLimit,
            totalUsed,
            remaining,
            percent,
        };
        lastFetchTime = now;
        return cachedBalance;
    }
    catch {
        return cachedBalance; // return stale cache on error
    }
}
function fetchJson(url, apiKey) {
    return new Promise((resolve) => {
        try {
            const parsedUrl = new URL(url);
            const isHttps = parsedUrl.protocol === 'https:';
            const client = isHttps ? https : http;
            const options = {
                hostname: parsedUrl.hostname,
                port: parsedUrl.port || (isHttps ? 443 : 80),
                path: parsedUrl.pathname + parsedUrl.search,
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                timeout: 5000,
            };
            const req = client.request(options, (res) => {
                const chunks = [];
                res.setEncoding('utf8');
                res.on('data', (chunk) => chunks.push(chunk));
                res.on('end', () => {
                    try {
                        resolve(JSON.parse(chunks.join('')));
                    }
                    catch {
                        resolve(null);
                    }
                });
            });
            req.on('error', () => resolve(null));
            req.on('timeout', () => {
                req.destroy();
                resolve(null);
            });
            req.end();
        }
        catch {
            resolve(null);
        }
    });
}
//# sourceMappingURL=balance-api.js.map