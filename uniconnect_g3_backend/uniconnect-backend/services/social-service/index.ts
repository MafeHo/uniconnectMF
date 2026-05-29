import 'reflect-metadata';
import * as dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response } from 'express';
import cors from 'cors';
import http from 'http';
import { Server } from 'socket.io';
import { AppDataSource } from '@uniconnect/database';
import { globalErrorHandler } from './src/infrastructure/http/middlewares/errorMiddleware';

// TypeORM Repositories
import { TypeOrmGroupRepository } from './src/infrastructure/database/TypeOrmGroupRepository';
import { TypeOrmGroupMemberRepository } from './src/infrastructure/database/TypeOrmGroupMemberRepository';
import { TypeOrmGroupRequestRepository } from './src/infrastructure/database/TypeOrmGroupRequestRepository';
import { TypeOrmEventRepository } from './src/infrastructure/database/TypeOrmEventRepository';
import { TypeOrmCategoryRepository } from './src/infrastructure/database/TypeOrmCategoryRepository';
import { TypeOrmEventSubscriptionRepository } from './src/infrastructure/database/TypeOrmEventSubscriptionRepository';
import { TypeOrmUserRepository } from './src/infrastructure/database/TypeOrmUserRepository';
import { TypeOrmAcademicCatalogRepository } from './src/infrastructure/database/TypeOrmAcademicCatalogRepository';
import { TypeOrmStudySessionRepository } from './src/infrastructure/database/TypeOrmStudySessionRepository';
import { TypeOrmResourceRepository } from './src/infrastructure/database/TypeOrmResourceRepository';
import { TypeOrmForumQuestionRepository } from './src/infrastructure/database/TypeOrmForumQuestionRepository';
import { TypeOrmForumAnswerRepository } from './src/infrastructure/database/TypeOrmForumAnswerRepository';

// --- INFRAESTRUCTURA OBSERVER ---
import studyGroupSubject from './src/application/observer/GrupoEstudioSubject';
import eventoUniversidadSubject from './src/application/observer/EventoUniversidadSubject';
import PersistenciaNotificacionObserver from './src/infrastructure/observers/PersistenciaNotificacionObserver';
import WebSocketNotificationObserver from './src/infrastructure/observers/WebSocketNotificationObserver';
import PushNotificationObserver from './src/infrastructure/observers/PushNotificationObserver';
import EventoUniversidadObserver from './src/infrastructure/observers/EventoUniversidadObserver';
import { StudySessionScheduler } from './src/application/scheduler/StudySessionScheduler';

// CoR Eslabones Foro
import { ValidarCamposForumHandler } from './src/application/validations/forum/ValidarCamposForumHandler';
import { ValidarMatriculaHandler } from './src/application/validations/forum/ValidarMatriculaHandler';
import { ValidarContenidoForumHandler } from './src/application/validations/forum/ValidarContenidoForumHandler';

// Casos de Uso
import { CreateGroup } from './src/application/use-cases/group/createGroup';
import { GetUserGroups } from './src/application/use-cases/group/getUserGroups';
import { GetGroupById } from './src/application/use-cases/group/getGroupById';
import { SearchGroups } from './src/application/use-cases/group/searchGroups';
import { CheckGroupNameUnique } from './src/application/use-cases/group/checkGroupNameUnique';
import { SendJoinRequest } from './src/application/use-cases/group/sendJoinRequest';
import { GetGroupRequests } from './src/application/use-cases/group/getGroupRequests';
import { HandleRequestAction } from './src/application/use-cases/group/handleRequestAction';
import { RemoveMember } from './src/application/use-cases/group/removeMember';
import { TransferAdmin } from './src/application/use-cases/group/transferAdmin';
import { AddMember } from './src/application/use-cases/group/addMember';
import { LeaveGroup } from './src/application/use-cases/group/leaveGroup';
import { GetAvailableStudents } from './src/application/use-cases/group/getAvailableStudents';
import { DeleteUserRequests } from './src/application/use-cases/group/deleteUserRequests';
import { RequestAdminTransfer } from './src/application/use-cases/group/requestAdminTransfer';
import { HandleAdminTransferResponse } from './src/application/use-cases/group/handleAdminTransferResponse';
import { GetEvents } from './src/application/use-cases/event/getEvents';
import { CreateEvent } from './src/application/use-cases/event/CreateEvent';
import { GetCategories } from './src/application/use-cases/event/GetCategories';
import { SubscribeToCategory } from './src/application/use-cases/event/SubscribeToCategory';
import { UnsubscribeFromCategory } from './src/application/use-cases/event/UnsubscribeFromCategory';
import { GetSubscribedCategories } from './src/application/use-cases/event/GetSubscribedCategories';

// Study Session Use Cases (US-V02)
import { CreateStudySession } from './src/application/use-cases/session/CreateStudySession';
import { CancelStudySession } from './src/application/use-cases/session/CancelStudySession';
import { GetGroupSessions } from './src/application/use-cases/session/GetGroupSessions';
import { UpdateAttendance } from './src/application/use-cases/session/UpdateAttendance';
import { UpdateAvailability } from './src/application/use-cases/session/UpdateAvailability';

// Resource Use Cases (US-V03)
import { OpenGraphService } from './src/application/services/OpenGraphService';
import { CreateResource } from './src/application/use-cases/resource/CreateResource';
import { GetGroupResources } from './src/application/use-cases/resource/GetGroupResources';
import { UpdateResource } from './src/application/use-cases/resource/UpdateResource';
import { DeleteResource } from './src/application/use-cases/resource/DeleteResource';
import { AddTagsToResource } from './src/application/use-cases/resource/AddTagsToResource';
import { RateResource } from './src/application/use-cases/resource/RateResource';
import { CommentResource } from './src/application/use-cases/resource/CommentResource';

// Forum Use Cases (US-V05)
import { CreateQuestion } from './src/application/use-cases/forum/CreateQuestion';
import { GetSubjectQuestions } from './src/application/use-cases/forum/GetSubjectQuestions';
import { GetQuestionDetail } from './src/application/use-cases/forum/GetQuestionDetail';
import { AnswerQuestion } from './src/application/use-cases/forum/AnswerQuestion';
import { GetQuestionAnswers } from './src/application/use-cases/forum/GetQuestionAnswers';
import { VoteQuestion } from './src/application/use-cases/forum/VoteQuestion';
import { VoteAnswer } from './src/application/use-cases/forum/VoteAnswer';
import { AcceptAnswer } from './src/application/use-cases/forum/AcceptAnswer';

// Controladores
import { GroupController } from './src/infrastructure/http/controllers/groupController';
import { EventController } from './src/infrastructure/http/controllers/eventController';
import { StudySessionController } from './src/infrastructure/http/controllers/studySessionController';
import { ResourceController } from './src/infrastructure/http/controllers/resourceController';
import { ForumController } from './src/infrastructure/http/controllers/forumController';

// Rutas
import { createGroupRoutes } from './src/infrastructure/http/routes/groupRoutes';
import { createEventRoutes } from './src/infrastructure/http/routes/eventRoutes';
import { createStudySessionRoutes } from './src/infrastructure/http/routes/studySessionRoutes';
import { createResourceRoutes } from './src/infrastructure/http/routes/resourceRoutes';
import { createForumRoutes } from './src/infrastructure/http/routes/forumRoutes';

// App setup (top-level for test compatibility)
const app: express.Application = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

async function bootstrap() {
  await AppDataSource.initialize();
  console.log('✅ TypeORM conectado a PostgreSQL');

  const groupRepo = new TypeOrmGroupRepository();
  const groupMemberRepo = new TypeOrmGroupMemberRepository();
  const groupRequestRepo = new TypeOrmGroupRequestRepository();
  const eventRepo = new TypeOrmEventRepository();
  const categoryRepo = new TypeOrmCategoryRepository();
  const subscriptionRepo = new TypeOrmEventSubscriptionRepository();
  const userRepo = new TypeOrmUserRepository();
  const catalogRepo = new TypeOrmAcademicCatalogRepository();
  const sessionRepo = new TypeOrmStudySessionRepository();
  const resourceRepo = new TypeOrmResourceRepository();
  const forumQuestionRepo = new TypeOrmForumQuestionRepository();
  const forumAnswerRepo = new TypeOrmForumAnswerRepository();

  const sessionScheduler = StudySessionScheduler.getInstance();
  sessionScheduler.init(sessionRepo, groupMemberRepo, groupRepo, process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006');

  const persistenceObserver = new PersistenciaNotificacionObserver();
  const wsObserver = new WebSocketNotificationObserver(io);
  const pushObserver = new PushNotificationObserver(process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006');

  studyGroupSubject.attach(persistenceObserver);
  studyGroupSubject.attach(wsObserver);
  studyGroupSubject.attach(pushObserver);

  const eventoObserver = new EventoUniversidadObserver(io, categoryRepo);
  eventoUniversidadSubject.attach(eventoObserver);

  console.log('✅ Sistema de Notificaciones (Observer) inicializado.');

  io.on('connection', (socket) => {
    const userId = socket.handshake.query.userId;
    if (userId && typeof userId === 'string') {
      socket.join(userId);
      console.log(`[Socket] Usuario ${userId} conectado.`);
    }
    socket.on('disconnect', () => console.log('[Socket] Cliente desconectado.'));
  });

  const camposHandler = new ValidarCamposForumHandler();
  const matriculaHandler = new ValidarMatriculaHandler(userRepo);
  const contenidoHandler = new ValidarContenidoForumHandler();
  camposHandler.setSiguiente(matriculaHandler).setSiguiente(contenidoHandler);

  const createGroupUC = new CreateGroup(groupRepo, groupMemberRepo);
  const getUserGroupsUC = new GetUserGroups(groupMemberRepo, groupRepo, catalogRepo, userRepo);
  const getGroupByIdUC = new GetGroupById(groupRepo, groupMemberRepo, groupRequestRepo, catalogRepo, userRepo);
  const searchGroupsUC = new SearchGroups(groupRepo, groupMemberRepo, groupRequestRepo, catalogRepo, userRepo);
  const checkGroupNameUniqueUC = new CheckGroupNameUnique(groupRepo);
  const sendJoinRequestUC = new SendJoinRequest(groupRepo, groupMemberRepo, groupRequestRepo, studyGroupSubject);
  const getGroupRequestsUC = new GetGroupRequests(groupRequestRepo);
  const handleRequestActionUC = new HandleRequestAction(groupMemberRepo, groupRequestRepo, groupRepo, studyGroupSubject);
  const removeMemberUC = new RemoveMember(groupMemberRepo);
  const transferAdminUC = new TransferAdmin(groupMemberRepo, groupRepo, studyGroupSubject);
  const addMemberUC = new AddMember(groupMemberRepo);
  const leaveGroupUC = new LeaveGroup(groupMemberRepo, groupRepo);
  const getAvailableStudentsUC = new GetAvailableStudents(groupMemberRepo, userRepo);
  const deleteUserRequestsUC = new DeleteUserRequests(groupRequestRepo);
  const requestAdminTransferUC = new RequestAdminTransfer(groupRepo, groupMemberRepo, userRepo, studyGroupSubject);
  const handleAdminTransferResponseUC = new HandleAdminTransferResponse(groupRepo, groupMemberRepo, studyGroupSubject);
  const getEventsUC = new GetEvents(eventRepo, categoryRepo);
  const createEventUC = new CreateEvent(eventRepo, eventoUniversidadSubject);
  const getCategoriesUC = new GetCategories(categoryRepo);
  const subscribeToCategoryUC = new SubscribeToCategory(subscriptionRepo);
  const unsubscribeFromCategoryUC = new UnsubscribeFromCategory(subscriptionRepo);
  const getSubscribedCategoriesUC = new GetSubscribedCategories(subscriptionRepo);

  const createSessionUC = new CreateStudySession(sessionRepo, groupMemberRepo, studyGroupSubject, sessionScheduler, groupRepo);
  const cancelSessionUC = new CancelStudySession(sessionRepo, groupMemberRepo, studyGroupSubject, sessionScheduler, groupRepo);
  const getGroupSessionsUC = new GetGroupSessions(sessionRepo, groupMemberRepo);
  const updateAttendanceUC = new UpdateAttendance(sessionRepo, groupMemberRepo);
  const updateAvailabilityUC = new UpdateAvailability(groupMemberRepo, groupRepo, studyGroupSubject);

  const ogService = new OpenGraphService();
  const createResourceUC = new CreateResource(resourceRepo, groupMemberRepo, ogService, studyGroupSubject, groupRepo);
  const getGroupResourcesUC = new GetGroupResources(resourceRepo, groupMemberRepo);
  const updateResourceUC = new UpdateResource(resourceRepo, groupMemberRepo, ogService);
  const deleteResourceUC = new DeleteResource(resourceRepo, groupMemberRepo);
  const addTagsUC = new AddTagsToResource(resourceRepo, groupMemberRepo);
  const rateResourceUC = new RateResource(resourceRepo, groupMemberRepo);
  const commentResourceUC = new CommentResource(resourceRepo, groupMemberRepo);

  const createQuestionUC = new CreateQuestion(forumQuestionRepo, camposHandler, studyGroupSubject);
  const getSubjectQuestionsUC = new GetSubjectQuestions(forumQuestionRepo);
  const getQuestionDetailUC = new GetQuestionDetail(forumQuestionRepo);
  const answerQuestionUC = new AnswerQuestion(forumAnswerRepo, forumQuestionRepo, userRepo, studyGroupSubject);
  const getQuestionAnswersUC = new GetQuestionAnswers(forumAnswerRepo, forumQuestionRepo);
  const voteQuestionUC = new VoteQuestion(forumQuestionRepo, userRepo);
  const voteAnswerUC = new VoteAnswer(forumAnswerRepo, forumQuestionRepo, userRepo);
  const acceptAnswerUC = new AcceptAnswer(forumAnswerRepo, forumQuestionRepo, studyGroupSubject);

  const groupCtrl = new GroupController({
    createGroup: createGroupUC, getUserGroups: getUserGroupsUC, getGroupById: getGroupByIdUC,
    searchGroups: searchGroupsUC, checkGroupNameUnique: checkGroupNameUniqueUC, sendJoinRequest: sendJoinRequestUC,
    getGroupRequests: getGroupRequestsUC, handleRequestAction: handleRequestActionUC, removeMember: removeMemberUC,
    transferAdmin: transferAdminUC, addMember: addMemberUC, leaveGroup: leaveGroupUC,
    getAvailableStudents: getAvailableStudentsUC, deleteUserRequests: deleteUserRequestsUC,
    requestAdminTransfer: requestAdminTransferUC, handleAdminTransferResponse: handleAdminTransferResponseUC
  });

  const eventCtrl = new EventController({
    getEvents: getEventsUC, createEvent: createEventUC, getCategories: getCategoriesUC,
    subscribeToCategory: subscribeToCategoryUC, unsubscribeFromCategory: unsubscribeFromCategoryUC,
    getSubscribedCategories: getSubscribedCategoriesUC
  });

  const sessionCtrl = new StudySessionController({
    createSession: createSessionUC, cancelSession: cancelSessionUC, getGroupSessions: getGroupSessionsUC,
    updateAttendance: updateAttendanceUC, updateAvailability: updateAvailabilityUC
  });

  const resourceCtrl = new ResourceController({
    createResource: createResourceUC, getGroupResources: getGroupResourcesUC, updateResource: updateResourceUC,
    deleteResource: deleteResourceUC, addTags: addTagsUC, rateResource: rateResourceUC, commentResource: commentResourceUC
  });

  const forumCtrl = new ForumController({
    createQuestion: createQuestionUC, getSubjectQuestions: getSubjectQuestionsUC, getQuestionDetail: getQuestionDetailUC,
    answerQuestion: answerQuestionUC, getQuestionAnswers: getQuestionAnswersUC, voteQuestion: voteQuestionUC,
    voteAnswer: voteAnswerUC, acceptAnswer: acceptAnswerUC
  });

  app.use(cors());
  app.use(express.json());
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', service: 'social-service', timestamp: new Date().toISOString() });
  });

  app.use('/groups', createResourceRoutes(resourceCtrl));
  app.use('/groups', createStudySessionRoutes(sessionCtrl));
  app.use('/groups', createGroupRoutes(groupCtrl));
  app.use('/events', createEventRoutes(eventCtrl));
  app.use('/subjects', createForumRoutes(forumCtrl));
  app.use(globalErrorHandler);

  if (process.env.NODE_ENV !== 'test') {
    const PORT = process.env.PORT || 3003;
    server.listen(PORT, () => {
      console.log(`👥 Social Service listo en puerto ${PORT}`);
      sessionScheduler.restoreActiveTimers().catch(err => console.error('[Scheduler] Error:', err));
    });
  }

  (app as any).server = server;
}

bootstrap().catch(err => { console.error('❌ Error iniciando social-service:', err); process.exit(1); });

export default app;
if (typeof module !== 'undefined') (module as any).exports = app;
