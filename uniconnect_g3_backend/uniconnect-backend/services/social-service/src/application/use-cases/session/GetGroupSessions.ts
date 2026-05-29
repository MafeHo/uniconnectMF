import { IStudySessionRepository, IGroupMemberRepository } from '../../../domain/repositories';
import { StudySession } from '../../../domain/StudySession';

export class GetGroupSessions {
  private sessionRepo: IStudySessionRepository;
  private groupMemberRepo: IGroupMemberRepository;

  constructor(sessionRepo: IStudySessionRepository, groupMemberRepo: IGroupMemberRepository) {
    this.sessionRepo = sessionRepo;
    this.groupMemberRepo = groupMemberRepo;
  }

  async execute(groupId: number, userId: number): Promise<StudySession[]> {
    const member = await this.groupMemberRepo.findByGroupAndUser(groupId, userId);
    if (!member) {
      throw new Error('Solo los miembros del grupo pueden ver las sesiones.');
    }

    const sessions = await this.sessionRepo.findByGroupId(groupId);

    for (const session of sessions) {
      if (session.attendees && session.attendees[String(userId)]) {
        (session as any).userAttendance = session.attendees[String(userId)];
      } else {
        (session as any).userAttendance = 'pending';
      }
      
      (session as any).isRecurring = session.seriesId !== null;
    }

    return sessions;
  }
}
export default GetGroupSessions;
