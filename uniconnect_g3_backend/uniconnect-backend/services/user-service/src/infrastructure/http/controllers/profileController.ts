import { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/errorMiddleware';
import GetFullProfile from '../../../application/use-cases/getFullProfile';
import SaveAcademicProfile, { SaveProfileInput } from '../../../application/use-cases/saveAcademicProfile';
import GetDecoratedProfile from '../../../application/use-cases/getDecoratedProfile';
import { UserSchemas } from '@uniconnect/api-types';

interface ProfileControllerUseCases {
  getFullProfile: GetFullProfile;
  saveAcademicProfile: SaveAcademicProfile;
  getDecoratedProfile: GetDecoratedProfile;
}

export default class ProfileController {
  private saveAcademicProfileUC: SaveAcademicProfile;
  private getDecoratedProfileUC: GetDecoratedProfile;

  constructor(useCases: ProfileControllerUseCases) {
    this.saveAcademicProfileUC = useCases.saveAcademicProfile;
    this.getDecoratedProfileUC = useCases.getDecoratedProfile;
  }

  public getProfile = asyncHandler(async (req: Request, res: Response) => {
    const parsed = UserSchemas.StudentIdParamSchema.parse(req.params);
    const studentId = Number(parsed.studentId);
    const profile = await this.getDecoratedProfileUC.execute(studentId, 'base');
    res.status(200).json(profile);
  });

  public getDecoratedProfile = asyncHandler(async (req: Request, res: Response) => {
    const parsed = UserSchemas.StudentIdParamSchema.parse(req.params);
    const studentId = Number(parsed.studentId);
    const { vista } = UserSchemas.GetDecoratedProfileQuerySchema.parse(req.query);
    const profile = await this.getDecoratedProfileUC.execute(studentId, vista || 'base');
    res.status(200).json(profile);
  });

  public upsertProfile = asyncHandler(async (req: Request, res: Response) => {
    const validatedBody = UserSchemas.SaveAcademicProfileRequestSchema.parse(req.body);

    const input: SaveProfileInput = {
      studentId: Number(validatedBody.studentId),
      biography: (validatedBody as any).biography,
      phone: (validatedBody as any).phone,
      age: (validatedBody as any).age,
      facultyId: (validatedBody as any).facultyId,
      academicLevelId: (validatedBody as any).academicLevelId,
      formationLevelId: (validatedBody as any).formationLevelId,
      careerId: (validatedBody as any).careerId,
      subjects: validatedBody.subjects,
    };

    const result = await this.saveAcademicProfileUC.execute(input);
    res.status(200).json(result);
  });
}
