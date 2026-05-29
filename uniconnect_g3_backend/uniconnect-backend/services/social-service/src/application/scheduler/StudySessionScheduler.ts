import axios from 'axios';
import { StudySession } from '../../domain/StudySession';
import {
  IStudySessionRepository,
  IGroupMemberRepository,
  IGroupRepository,
} from '../../domain/repositories';

export class StudySessionScheduler {
  private static instance: StudySessionScheduler | null = null;
  private timers: Map<string, NodeJS.Timeout> = new Map();
  
  private sessionRepo!: IStudySessionRepository;
  private groupMemberRepo!: IGroupMemberRepository;
  private groupRepo!: IGroupRepository;
  private notificationServiceUrl!: string;
  private isInitialized = false;

  private constructor() {}

  public static getInstance(): StudySessionScheduler {
    if (!StudySessionScheduler.instance) {
      StudySessionScheduler.instance = new StudySessionScheduler();
    }
    return StudySessionScheduler.instance;
  }

  public init(
    sessionRepo: IStudySessionRepository,
    groupMemberRepo: IGroupMemberRepository,
    groupRepo: IGroupRepository,
    notificationServiceUrl: string
  ): void {
    this.sessionRepo = sessionRepo;
    this.groupMemberRepo = groupMemberRepo;
    this.groupRepo = groupRepo;
    this.notificationServiceUrl = notificationServiceUrl;
    this.isInitialized = true;
    console.log('[StudySessionScheduler] Initialized with notification service url:', notificationServiceUrl);
  }

  public schedule(session: StudySession): void {
    if (!this.isInitialized) {
      console.warn('[StudySessionScheduler] Cannot schedule: Scheduler is not initialized.');
      return;
    }

    if (!session.id) {
      console.warn('[StudySessionScheduler] Cannot schedule: Session has no id.');
      return;
    }

    if (session.status === 'cancelled') {
      return;
    }

    const [year, month, day] = session.date.split('-').map(Number);
    const [hour, minute] = session.time.split(':').map(Number);
    const sessionDateObj = new Date(year, month - 1, day, hour, minute, 0, 0);

    const reminderMinutes = session.reminderMinutesBefore ?? 30;
    const reminderTimeMs = sessionDateObj.getTime() - reminderMinutes * 60 * 1000;
    const delay = reminderTimeMs - Date.now();

    if (delay <= 0) {
      console.log(`[StudySessionScheduler] Reminder delay <= 0 for session ${session.id}. Skipping scheduler.`);
      return;
    }

    this.cancel(String(session.id));

    const timer = setTimeout(() => {
      this.sendReminder(session).catch((err) => {
        console.error('[StudySessionScheduler] Error in sendReminder callback:', err);
      });
    }, delay);

    this.timers.set(String(session.id), timer);
    console.log(
      `[StudySessionScheduler] Scheduled reminder for session ${session.id} ("${session.title}") in ${Math.round(
        delay / 1000 / 60
      )} minutes.`
    );
  }

  public cancel(sessionId: string): void {
    const timer = this.timers.get(sessionId);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(sessionId);
      console.log(`[StudySessionScheduler] Cancelled active timer for session ${sessionId}.`);
    }
  }

  private async sendReminder(session: StudySession): Promise<void> {
    console.log(`[StudySessionScheduler] Triggering reminder for session ${session.id}...`);

    const members = await this.groupMemberRepo.findByGroupId(session.groupId);
    if (members.length === 0) {
      console.log(`[StudySessionScheduler] No members to notify in group ${session.groupId}.`);
      this.timers.delete(String(session.id!));
      return;
    }

    const group = await this.groupRepo.findById(session.groupId);
    const groupName = group ? group.name : 'tu grupo';

    for (const member of members) {
      try {
        await axios.post(`${this.notificationServiceUrl}/notify`, {
          event: 'RECORDATORIO_SESION',
          payload: {
            userId: member.userId,
            sessionId: session.id,
            sessionTitle: session.title,
            sessionDate: session.date,
            sessionTime: session.time,
            groupId: session.groupId,
            groupName: groupName,
          },
        });
      } catch (error: unknown) {
        console.error(
          `[StudySessionScheduler] Failed to dispatch HTTP notification to user ${member.userId}:`,
          error instanceof Error ? error.message : String(error)
        );
      }
    }

    this.timers.delete(String(session.id!));
    console.log(`[StudySessionScheduler] Reminder dispatched and timer cleared for session ${session.id}.`);
  }

  public async restoreActiveTimers(): Promise<void> {
    if (!this.isInitialized) {
      console.warn('[StudySessionScheduler] Cannot restore: Scheduler not initialized.');
      return;
    }

    try {
      const upcomingSessions = await this.sessionRepo.findUpcoming(1440);
      let count = 0;
      for (const session of upcomingSessions) {
        this.schedule(session);
        count++;
      }
      console.log(`[StudySessionScheduler] Successfully restored ${count} active study session timers.`);
    } catch (err: unknown) {
      console.error('[StudySessionScheduler] Error restoring active timers from database:', err instanceof Error ? err.message : String(err));
    }
  }
}

export default StudySessionScheduler;
