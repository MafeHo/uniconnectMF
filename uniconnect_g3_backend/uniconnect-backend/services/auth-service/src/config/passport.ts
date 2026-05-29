import passport from 'passport';
import { Strategy as GoogleStrategy, Profile, VerifyCallback } from 'passport-google-oauth20';
import jwt from 'jsonwebtoken';
import { User, AppDataSource } from '@uniconnect/database';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-in-production';
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];

const configurePassport = () => {
  const userRepo = AppDataSource.getRepository(User);

  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID || '',
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
        callbackURL: `${process.env.BASE_URL}/auth/google/callback`,
        proxy: true,
      },
      async (_accessToken: string, _refreshToken: string, profile: Profile, done: VerifyCallback) => {
        try {
          const email = profile.emails?.[0]?.value;
          console.log('[Passport] Google profile received:', JSON.stringify({ email, emails: profile.emails, id: profile.id, displayName: profile.displayName }));
          if (!email) {
            return done(null, false, { message: 'Dominio no permitido' });
          }

          const allowedDomains = (process.env.ALLOWED_DOMAINS || 'ucaldas.edu.co').split(',').map(d => d.trim());
          const isAllowed = allowedDomains.some(domain => email.endsWith(`@${domain}`));
          console.log('[Passport] Domain email:', email);
          console.log('[Passport] Domain domains:', allowedDomains);
          console.log('[Passport] Domain result:', isAllowed);
          if (!isAllowed) {
            return done(null, false, { message: 'Dominio no permitido' });
          }

          const googleSub = profile.id;
          console.log('[Passport] Looking up user by google_sub:', googleSub);
          let user = await userRepo.findOne({ where: { google_sub: googleSub } });
          console.log('[Passport] User found:', user ? user.id_user : 'null');

          if (!user) {
            console.log('[Passport] Creating new user for email:', email);
            user = userRepo.create({
              full_name: profile.displayName || '',
              email,
              google_sub: googleSub,
              picture: profile.photos?.[0]?.value,
              id_role: 2, // role 'student' por defecto
            });
            console.log('[Passport] Saving new user...');
            await userRepo.save(user);
            console.log('[Passport] User saved with id:', user.id_user);
          }

          console.log('[Passport] Signing JWT for user:', user.id_user);
          const token = jwt.sign(
            { id_user: user.id_user, email: user.email, full_name: user.full_name },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
          );

          console.log('[Passport] Authentication complete, calling done with success');
          return done(null, { user, token });
        } catch (error: unknown) {
          console.error('[Passport] ERROR in strategy:', error);
          return done(error as Error, undefined);
        }
      }
    )
  );
};

export default configurePassport;
