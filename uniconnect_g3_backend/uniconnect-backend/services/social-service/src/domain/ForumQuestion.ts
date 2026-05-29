export class ForumQuestion {
  public id?: number;
  public title: string;
  public body: string;
  public authorId: number;
  public authorName: string;
  public subjectId: number;
  public status: 'open' | 'resolved';
  public acceptedAnswerId: number | null;
  public voteCount: number;
  public votes: Record<string, 1 | -1>;
  public createdAt: Date;
  public updatedAt: Date;

  constructor(data: Partial<ForumQuestion>) {
    this.id = data.id;
    this.title = data.title || '';
    this.body = data.body || '';
    this.authorId = data.authorId || 0;
    this.authorName = data.authorName || '';
    this.subjectId = data.subjectId || 0;
    this.status = data.status || 'open';
    this.acceptedAnswerId = data.acceptedAnswerId || null;
    this.voteCount = typeof data.voteCount === 'number' ? data.voteCount : 0;
    this.votes = data.votes || {};
    this.createdAt = data.createdAt instanceof Date ? data.createdAt : new Date();
    this.updatedAt = data.updatedAt instanceof Date ? data.updatedAt : new Date();
  }

  validate(): void {
    if (!this.title || this.title.trim().length < 5) {
      throw new Error('INVALID_TITLE');
    }
    if (!this.body || this.body.trim().length < 10) {
      throw new Error('INVALID_BODY');
    }
    if (!this.authorId || !this.authorName) {
      throw new Error('MISSING_AUTHOR');
    }
    if (!this.subjectId) {
      throw new Error('MISSING_SUBJECT');
    }
  }

  applyVote(userId: string, value: 1 | -1): void {
    this.votes[userId] = value;
    this.recalculateVoteCount();
    this.updatedAt = new Date();
  }

  removeVote(userId: string): void {
    delete this.votes[userId];
    this.recalculateVoteCount();
    this.updatedAt = new Date();
  }

  private recalculateVoteCount(): void {
    this.voteCount = Object.values(this.votes).reduce((sum, current) => sum + current, 0);
  }
}
