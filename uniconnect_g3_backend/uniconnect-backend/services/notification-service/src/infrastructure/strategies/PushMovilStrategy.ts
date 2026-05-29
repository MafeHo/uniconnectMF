import { INotificacionStrategy, StrategyResult } from '../../domain/strategies/INotificacionStrategy';
import { INotificacionDTO } from '../../domain/entities/INotificacion';
import { ITokenRepository } from '../../domain/repositories/ITokenRepository';

export class PushMovilStrategy implements INotificacionStrategy {
  public canal: string;
  private tokenRepo: ITokenRepository;

  constructor(tokenRepo: ITokenRepository) {
    this.tokenRepo = tokenRepo;
    this.canal = 'push';
  }

  async enviar(notification: INotificacionDTO): Promise<StrategyResult> {
    try {
      console.log(`[PushMovilStrategy] Fetching tokens for user ${notification.userId}`);
      const tokens = await this.tokenRepo.getTokensByUserId(notification.userId);

      if (!tokens || tokens.length === 0) {
        console.log(`[PushMovilStrategy] No tokens found for user ${notification.userId}. Skipping.`);
        return { canal: 'push', enviado: false, error: 'NO_TOKENS' };
      }

      // TODO: Replace with alternative push provider (e.g., OneSignal, Expo Push Notifications)
      console.log(`[PushMovilStrategy] Push notifications pending — provider not yet configured. Tokens: ${tokens.length}`);

      return {
        canal: 'push',
        enviado: false,
        error: 'PUSH_PROVIDER_NOT_CONFIGURED',
        detalles: {
          totalTokens: tokens.length,
        },
      };
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('[PushMovilStrategy] Critical Error:', errMsg);
      return {
        canal: 'push',
        enviado: false,
        error: errMsg,
      };
    }
  }
}
