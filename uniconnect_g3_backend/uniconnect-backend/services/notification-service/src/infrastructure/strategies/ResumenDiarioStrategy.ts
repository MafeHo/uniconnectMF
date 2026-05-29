import { INotificacionStrategy, StrategyResult } from '../../domain/strategies/INotificacionStrategy';
import { INotificacionDTO } from '../../domain/entities/INotificacion';

// In-memory daily buffer (replaces Firestore daily_buffer collection)
const dailyBuffer: Map<string, Array<{ title: string; body: string; type: string; timestamp: string }>> = new Map();

export function getDailyBuffer(): typeof dailyBuffer {
  return dailyBuffer;
}

export class ResumenDiarioStrategy implements INotificacionStrategy {
  public canal: string;

  constructor() {
    this.canal = 'resumen_diario';
  }

  async enviar(notification: INotificacionDTO): Promise<StrategyResult> {
    try {
      const { userId, title, body, type } = notification;

      if (!dailyBuffer.has(userId)) {
        dailyBuffer.set(userId, []);
      }
      const userBuffer = dailyBuffer.get(userId)!;
      userBuffer.push({
        title: title || '',
        body: body || '',
        type: type || 'general',
        timestamp: new Date().toISOString(),
      });

      console.log(`[ResumenDiarioStrategy] 🕒 Notificación "${title}" guardada en daily_buffer para el usuario ${userId}.`);

      return {
        success: true,
        channel: 'resumen_diario',
        canal: this.canal,
        enviado: true,
      };
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('[ResumenDiarioStrategy] Error:', errMsg);
      throw error;
    }
  }
}
