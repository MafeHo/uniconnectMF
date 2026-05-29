import * as cron from 'node-cron';
import { getDailyBuffer } from '../strategies/ResumenDiarioStrategy';

function enviarEmailResumen(userId: string, contenido: string): void {
  console.log(`\n📧 [EMAIL RESUMEN SIMULADO] -> Para: ${userId}`);
  console.log(`====================================================`);
  console.log(contenido);
  console.log(`====================================================\n`);
}

export async function processDailySummary(): Promise<void> {
  console.log('[DailySummaryJob] 🔄 Iniciando procesamiento del buffer diario...');
  const dailyBuffer = getDailyBuffer();

  if (dailyBuffer.size === 0) {
    console.log('[DailySummaryJob] No hay usuarios en el buffer diario.');
    return;
  }

  for (const [userId, notifications] of dailyBuffer.entries()) {
    try {
      if (notifications.length === 0) continue;

      let totalMessages = 0;
      let totalMentions = 0;
      let totalEvents = 0;
      let other = 0;

      for (const notif of notifications) {
        if (notif.type === 'NUEVO_MENSAJE') totalMessages++;
        else if (notif.type === 'MENCION') totalMentions++;
        else if (notif.type === 'NUEVO_EVENTO') totalEvents++;
        else other++;
      }

      const contenido = `Hola,\nAquí tienes tu resumen diario en UniConnect:\n` +
        `- 💬 ${totalMessages} mensajes nuevos.\n` +
        `- 🔔 ${totalMentions} menciones en grupos.\n` +
        `- 📅 ${totalEvents} eventos nuevos.\n` +
        `- 📌 ${other} otras notificaciones.\n\n` +
        `¡Revisa la plataforma para más detalles!`;

      enviarEmailResumen(userId, contenido);

      // Clear buffer for this user
      dailyBuffer.set(userId, []);

      console.log(`[DailySummaryJob] ✅ Resumen enviado y buffer limpiado para ${userId}`);
    } catch (userError: unknown) {
      const errMsg = userError instanceof Error ? userError.message : String(userError);
      console.error(`[DailySummaryJob] ❌ Error procesando al usuario ${userId}:`, errMsg);
    }
  }

  console.log('[DailySummaryJob] 🏁 Procesamiento del resumen diario finalizado.');
}

export function startDailySummaryJob(): void {
  cron.schedule('0 20 * * *', () => {
    processDailySummary();
  });
  console.log('⏰ Daily Summary Job programado para ejecutarse a las 20:00 diariamente.');
}
