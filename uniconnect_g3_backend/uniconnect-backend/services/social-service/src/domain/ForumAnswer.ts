export class ForumAnswer {
  public id?: number;
  public questionId: number;
  public body: string;
  public authorId: number;
  public authorName: string;
  public isAccepted: boolean;
  public voteCount: number;
  public votes: Record<string, 1 | -1>;
  public createdAt: Date;
  public updatedAt: Date;

  constructor(data: Partial<ForumAnswer>) {
    this.id = data.id;
    this.questionId = data.questionId || 0;
    this.body = data.body || '';
    this.authorId = data.authorId || 0;
    this.authorName = data.authorName || '';
    this.isAccepted = data.isAccepted || false;
    this.voteCount = typeof data.voteCount === 'number' ? data.voteCount : 0;
    this.votes = data.votes || {};
    this.createdAt = data.createdAt instanceof Date ? data.createdAt : new Date();
    this.updatedAt = data.updatedAt instanceof Date ? data.updatedAt : new Date();
  }

  validate(): void {
    if (!this.questionId) {
      throw new Error('MISSING_QUESTION_ID');
    }
    if (!this.body || this.body.trim().length < 10) {
      throw new Error('INVALID_BODY');
    }
    if (!this.authorId || !this.authorName) {
      throw new Error('MISSING_AUTHOR');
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

  markAsAccepted(): void {
    this.isAccepted = true;
    this.updatedAt = new Date();
  }

  private recalculateVoteCount(): void {
    this.voteCount = Object.values(this.votes).reduce((sum, current) => sum + current, 0);
  }
}
