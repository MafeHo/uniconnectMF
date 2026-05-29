import * as dotenv from 'dotenv';
dotenv.config();

import 'reflect-metadata';
import express, { Express } from 'express';
import cors from 'cors';
import { AppDataSource } from '@uniconnect/database';

import { TypeOrmUserRepository } from './repositories/TypeOrmUserRepository';
import { TypeOrmAcademicProfileRepository } from './repositories/TypeOrmAcademicProfileRepository';
import { TypeOrmAcademicCatalogRepository } from './repositories/TypeOrmAcademicCatalogRepository';
import { TypeOrmStatsRepository } from './repositories/TypeOrmStatsRepository';

import GetFullProfile from './application/use-cases/getFullProfile';
import SaveAcademicProfile from './application/use-cases/saveAcademicProfile';
import SearchStudents from './application/use-cases/searchStudents';
import GetDecoratedProfile from './application/use-cases/getDecoratedProfile';

import ProfileController from './infrastructure/http/controllers/profileController';
import SearchController from './infrastructure/http/controllers/searchController';

import createProfileRoutes from './infrastructure/http/routes/profileRoutes';
import createSearchRoutes from './infrastructure/http/routes/searchRoutes';
import { globalErrorHandler } from './infrastructure/http/middlewares/errorMiddleware';

const userRepo = new TypeOrmUserRepository();
const academicProfileRepo = new TypeOrmAcademicProfileRepository();
const catalogRepo = new TypeOrmAcademicCatalogRepository();
const statsRepo = new TypeOrmStatsRepository();

const getFullProfileUC = new GetFullProfile(academicProfileRepo, userRepo, catalogRepo);
const saveAcademicProfileUC = new SaveAcademicProfile(academicProfileRepo, userRepo, catalogRepo, getFullProfileUC);
const searchStudentsUC = new SearchStudents(academicProfileRepo, userRepo);
const getDecoratedProfileUC = new GetDecoratedProfile(getFullProfileUC, statsRepo);

const profileCtrl = new ProfileController({
  getFullProfile: getFullProfileUC,
  saveAcademicProfile: saveAcademicProfileUC,
  getDecoratedProfile: getDecoratedProfileUC
});

const searchCtrl = new SearchController({
  searchStudents: searchStudentsUC
});

const app: Express = express();

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'user-service',
    timestamp: new Date().toISOString()
  });
});

app.use('/profile', createProfileRoutes(profileCtrl));
app.use('/search', createSearchRoutes(searchCtrl));

app.use(globalErrorHandler);

async function startServer() {
  try {
    await AppDataSource.initialize();
    console.log('✅ PostgreSQL conectado (user-service)');

    const PORT = process.env.PORT || 3002;
    app.listen(PORT, () => {
      console.log(`👤 User Service ejecutándose en puerto ${PORT}`);
    });
  } catch (error) {
    console.error('❌ Error al conectar PostgreSQL:', error);
    process.exit(1);
  }
}

startServer();

export default app;
