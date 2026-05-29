/**
 * Jest Global Setup
 * Se ejecuta una vez antes de todos los tests
 * CRÍTICO: Protege contra usar BD de producción
 */

module.exports = async () => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'FALLO CRÍTICO: NO SE PUEDEN EJECUTAR TESTS EN PRODUCCIÓN. ' +
      'Esto protege tu BD de usuarios reales. ' +
      'Ejecuta: NODE_ENV=test npm test'
    );
  }

  process.env.NODE_ENV = 'test';
  process.env.PGDATABASE = process.env.PGDATABASE || 'uniconnect_test';

  console.log('════════════════════════════════════════════════════════');
  console.log('AMBIENTE DE TESTING CONFIGURADO (SOCIAL-SERVICE WORKER)');
  console.log('════════════════════════════════════════════════════════');
  console.log('NODE_ENV:', process.env.NODE_ENV);
  console.log('PostgreSQL DB:', process.env.PGDATABASE);
  console.log('════════════════════════════════════════════════════════');
};
