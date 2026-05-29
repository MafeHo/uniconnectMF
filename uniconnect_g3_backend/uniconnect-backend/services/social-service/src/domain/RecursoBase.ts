import { IRecurso } from './IRecurso';

export interface ResourceComment {
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

export interface OpenGraphData {
  title: string | null;
  description: string | null;
  image: string | null;
}

export interface RecursoBaseParams {
  id?: number;
  groupId: number;
  title: string;
  description?: string;
  url: string;
  type: 'link' | 'file' | 'note';
  uploaderId: number;
  uploaderName: string;
  openGraph?: OpenGraphData | null;
  tags?: string[];
  ratings?: Record<string, number>;
  averageRating?: number;
  comments?: ResourceComment[];
  createdAt?: Date | unknown;
  updatedAt?: Date | unknown;
}

export class RecursoBase implements IRecurso {
  public id?: number;
  public groupId: number;
  public title: string;
  public description: string;
  public url: string;
  public type: 'link' | 'file' | 'note';
  public uploaderId: number;
  public uploaderName: string;
  public openGraph?: OpenGraphData | null;
  public tags?: string[];
  public ratings?: Record<string, number>;
  public averageRating?: number;
  public comments?: ResourceComment[];
  public createdAt: Date;
  public updatedAt: Date;

  constructor(params: RecursoBaseParams) {
    this.id = params.id;
    this.groupId = params.groupId;
    this.title = params.title;
    this.description = params.description || '';
    this.url = params.url;
    this.type = params.type;
    this.uploaderId = params.uploaderId;
    this.uploaderName = params.uploaderName;
    this.openGraph = params.openGraph;
    this.tags = params.tags || [];
    this.ratings = params.ratings || {};
    this.averageRating = params.averageRating;
    this.comments = params.comments || [];
    this.createdAt = params.createdAt instanceof Date ? params.createdAt : new Date();
    this.updatedAt = params.updatedAt instanceof Date ? params.updatedAt : new Date();
  }

  validate(): void {
    if (!this.title || this.title.trim().length < 3) {
      throw new Error('TITLE_TOO_SHORT');
    }
    if (!this.url) {
      throw new Error('MISSING_URL');
    }
    if (!this.groupId) {
      throw new Error('MISSING_GROUP_ID');
    }
  }

  getMetadata(): Record<string, unknown> {
    return {
      id: this.id,
      groupId: this.groupId,
      title: this.title,
      description: this.description,
      url: this.url,
      type: this.type,
      uploaderId: this.uploaderId,
      uploaderName: this.uploaderName,
      openGraph: this.openGraph,
      tags: this.tags,
      ratings: this.ratings,
      averageRating: this.averageRating,
      comments: this.comments,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  getContenido(): string {
    return this.url;
  }
}
