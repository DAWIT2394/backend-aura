
import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import connectDB from './config/db.js';
import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';
import { UPLOAD_DIR, cloudinaryEnabled } from './utils/storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ========================================
// ENVIRONMENT VALIDATION
// ========================================

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing.');
  process.exit(1);
}

const app = express();

const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0';

const isProd = process.env.NODE_ENV === 'production';

// ========================================
// CORS CONFIGURATION
// ========================================

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

// ========================================
// MIDDLEWARE
// ========================================

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin',
    },
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      const normalizedOrigin = origin?.replace(/\/$/, '');

      if (!origin || allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (!isProd) {
  app.use(morgan('dev'));
}

// ========================================
// ROOT ROUTE
// ========================================

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to AURA Beauty Salon API',
    status: 'Running',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      api: '/api',
    },
  });
});

// ========================================
// HEALTH CHECK
// ========================================

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'AURA API is running',
    environment: process.env.NODE_ENV || 'development',
  });
});

// ========================================
// UPLOADS
// ========================================

app.use(
  '/uploads',
  express.static(UPLOAD_DIR, {
    maxAge: '30d',
    fallthrough: false,
  })
);

// ========================================
// API ROUTES
// ========================================

app.use('/api', apiRoutes);

// ========================================
// FRONTEND PRODUCTION BUILD
// ========================================

const clientDist = path.join(__dirname, '..', 'frontend', 'dist');

if (isProd && fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist, {
      maxAge: '7d',
      index: false,
    })
  );

  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// ========================================
// ERROR HANDLING
// ========================================

app.use(notFound);
app.use(errorHandler);

// ========================================
// START SERVER
// ========================================

const startServer = async () => {
  const server = app.listen(PORT, HOST, async () => {
    console.log('================================');
    console.log('AURA API SERVER STARTED');
    console.log(`Host: ${HOST}`);
    console.log(`Port: ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(
      `Image Storage: ${
        cloudinaryEnabled() ? 'Cloudinary' : 'Local Uploads'
      }`
    );
    console.log('================================');

    try {
      await connectDB();
      console.log('MongoDB connected successfully');
    } catch (error) {
      console.error('MongoDB connection failed:', error.message);

      server.close(() => {
        process.exit(1);
      });
    }
  });

  server.on('error', (error) => {
    console.error('HTTP Server Error:', error);
    process.exit(1);
  });
};

startServer();
