import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const BACKEND_URL = process.env.BACKEND_URL || 'http://backend:4000';

// Proxy middleware for all API routes (including new auth and health endpoints)
app.use(['/users', '/wallets', '/transfer', '/batches', '/health'], createProxyMiddleware({
    target: BACKEND_URL,
    changeOrigin: true,
}));

// Serve static files from the build directory
app.use(express.static(path.join(__dirname, 'dist')));

// Fallback to index.html for SPA-like behavior (if needed)
app.get(/^.*$/, (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Frontend server running on port ${PORT}`);
    console.log(`Proxying API requests to: ${BACKEND_URL}`);
});
