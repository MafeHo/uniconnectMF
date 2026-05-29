import dotenv from 'dotenv';
dotenv.config();

import 'reflect-metadata';
import express, { Express } from 'express';
import passport from 'passport';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { AppDataSource } from '@uniconnect/database';

import configurePassport from './src/config/passport';
import { createAuthRoutes } from './src/infrastructure/http/routes/authRoutes';
import { createGoogleTokenRoutes } from './src/infrastructure/http/routes/googleTokenRoutes';
import { AuthController } from './src/infrastructure/http/controllers/authController';
import { GoogleTokenController } from './src/infrastructure/http/controllers/GoogleTokenController';
import { globalErrorHandler } from './src/infrastructure/http/middlewares/errorMiddleware';

const authController = new AuthController();
const googleTokenController = new GoogleTokenController();

configurePassport();

const app: Express = express();

app.disable('x-powered-by');
app.use(express.json());
app.use(cookieParser());

const allowedOrigins = [
  process.env.DASHBOARD_URL,
  process.env.BASE_URL,
].filter((origin): origin is string => !!origin);

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

app.use(passport.initialize());

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'auth-service',
    timestamp: new Date().toISOString()
  });
});

app.use('/', createAuthRoutes(authController));
app.use('/', createGoogleTokenRoutes(googleTokenController));

app.use(globalErrorHandler);

async function startServer() {
  try {
    await AppDataSource.initialize();
    console.log('✅ PostgreSQL conectado');

    if (process.env.NODE_ENV !== 'test') {
      const PORT = process.env.PORT || 3001;
      app.listen(PORT, () => console.log(`🔐 Auth Service listo en puerto ${PORT}`));
    }
  } catch (error) {
    console.error('❌ Error al conectar PostgreSQL:', error);
    process.exit(1);
  }
}

startServer();

export default app;
