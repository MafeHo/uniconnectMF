import {
  IStudySessionRepository,
  IGroupMemberRepository,
  IGroupRepository,
} from '../../../domain/repositories';
import { StudySession } from '../../../domain/StudySession';
import { ISubject, GroupEvents } from '../../../domain/observer/ISubject';
import { StudySessionScheduler } from '../../scheduler/StudySessionScheduler';

export class CreateStudySession {
  private sessionRepo: IStudySessionRepository;
  private groupMemberRepo: IGroupMemberRepository;
  private studyGroupSubject: ISubject;
  private sessionScheduler: StudySessionScheduler;
  private groupRepo?: IGroupRepository;

  constructor(
    sessionRepo: IStudySessionRepository,
    groupMemberRepo: IGroupMemberRepository,
    studyGroupSubject: ISubject,
    sessionScheduler: StudySessionScheduler,
    groupRepo?: IGroupRepository
  ) {
    this.sessionRepo = sessionRepo;
    this.groupMemberRepo = groupMemberRepo;
    this.studyGroupSubject = studyGroupSubject;
    this.sessionScheduler = sessionScheduler;
    this.groupRepo = groupRepo;
  }

  async execute(
    groupId: number,
    creatorId: number,
    sessionData: {
      title: string;
      description?: string;
      date: string;
      time: string;
      duration: number;
      location: string;
      recurrenceRule?: { frequency: 'weekly'; endDate: string };
      reminderMinutesBefore?: number;
    }
  ): Promise<StudySession[]> {
    const member = await this.groupMemberRepo.findByGroupAndUser(groupId, creatorId);
    if (!member) {
      throw new Error('Solo los miembros activos del grupo pueden crear sesiones.');
    }

    let groupName = 'el grupo';
    if (this.groupRepo) {
      const group = await this.groupRepo.findById(groupId);
      if (!group) {
        throw new Error('El grupo especificado no existe.');
      }
      if (group.state === 'bloqueado' || group.state === 'disuelto') {
        throw new Error('No se pueden programar sesiones en un grupo bloqueado o disuelto.');
      }
      groupName = group.name;
    }

    const baseSession = new StudySession({
      groupId,
      title: sessionData.title,
      description: sessionData.description,
      date: sessionData.date,
      time: sessionData.time,
      duration: sessionData.duration,
      location: sessionData.location,
      creatorId,
      recurrenceRule: sessionData.recurrenceRule,
      reminderMinutesBefore: sessionData.reminderMinutesBefore,
      status: 'scheduled',
      attendees: { [String(creatorId)]: 'confirmed' },
    });

    baseSession.validate();

    let createdSessions: StudySession[] = [];

    if (sessionData.recurrenceRule) {
      const recurringSessions = StudySession.generateRecurringSeries(
        baseSession,
        sessionData.recurrenceRule.endDate
      );

      const ids = await this.sessionRepo.createBatch(recurringSessions);
      for (let i = 0; i < recurringSessions.length; i++) {
        recurringSessions[i].id = ids[i];
        this.sessionScheduler.schedule(recurringSessions[i]);
      }
      createdSessions = recurringSessions;
    } else {
      const id = await this.sessionRepo.create(baseSession);
      baseSession.id = id;
      this.sessionScheduler.schedule(baseSession);
      createdSessions = [baseSession];
    }

    const allMembers = await this.groupMemberRepo.findByGroupId(groupId);
    for (const m of allMembers) {
      if (m.userId !== creatorId) {
        this.studyGroupSubject.notify(GroupEvents.SESION_CREADA, {
          groupId,
          groupName,
          targetUserId: m.userId,
          sessionTitle: baseSession.title,
          sessionId: baseSession.id,
          userName: m.userName || 'Un compañero',
        });
      }
    }

    return createdSessions;
  }
}
export default CreateStudySession;
