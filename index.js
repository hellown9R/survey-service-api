import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { PORT } from './config.js';
import surveysRouter from './routes/surveys.js';
import sdkRouter from './routes/sdk.js';
import responsesRouter from './routes/responses.js';
import authRouter from './routes/auth.js';

console.log("Loaded ACCOUNT_ID:", process.env.ACCOUNT_ID);

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

app.use(cors());
app.use(express.json());
app.use(cookieParser());

// 1. Serve static files (widget.js and test.html)
app.use('/sdk/js', express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'public')));

// 2. Authentication routes
app.use('/auth', authRouter);

// 3. Admin API
app.use('/api/surveys', surveysRouter);

// 4. SDK API
// CRITICAL FIX: Mount specific routes BEFORE generic ones
app.use('/sdk/responses', responsesRouter);
app.use('/sdk', sdkRouter);

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});