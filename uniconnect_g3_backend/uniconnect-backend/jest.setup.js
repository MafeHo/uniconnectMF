/**
 * Root Jest Setup Script
 * Se ejecuta automáticamente antes de cargar cada archivo de prueba en el worker
 * CRÍTICO: Configura el entorno de prueba aislado y seguro
 */

if (process.env.NODE_ENV === 'production') {
  throw new Error(
    'FALLO CRÍTICO: NO SE PUEDEN EJECUTAR TESTS EN PRODUCCIÓN. ' +
    'Esto protege tu base de datos de usuarios reales.'
  );
}

// Inyectar variables de entorno de prueba para PostgreSQL
process.env.NODE_ENV = 'test';
process.env.PGHOST = process.env.PGHOST || 'localhost';
process.env.PGPORT = process.env.PGPORT || '5432';
process.env.PGUSER = process.env.PGUSER || 'postgres';
process.env.PGPASSWORD = process.env.PGPASSWORD || 'postgres';
process.env.PGDATABASE = process.env.PGDATABASE || 'uniconnect_test';
process.env.PG_SSL = process.env.PG_SSL || 'false';

// Mockear variables necesarias para Passport y CORS para evitar fallos de inicialización
process.env.GOOGLE_CLIENT_ID = 'mock-google-client-id';
process.env.GOOGLE_CLIENT_SECRET = 'mock-google-client-secret';
process.env.BASE_URL = 'http://localhost:3001';
process.env.DASHBOARD_URL = 'http://localhost:3000';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing-only';

console.log('════════════════════════════════════════════════════════');
console.log('CONFIGURACIÓN GLOBAL JEST EN WORKER - TESTING INICIADO');
console.log('  NODE_ENV:', process.env.NODE_ENV);
console.log('  PostgreSQL Host:', process.env.PGHOST);
console.log('  PostgreSQL Port:', process.env.PGPORT);
console.log('  PostgreSQL DB:', process.env.PGDATABASE);
console.log('  OAuth Google ID:', process.env.GOOGLE_CLIENT_ID);
console.log('  OAuth Google Sec:', process.env.GOOGLE_CLIENT_SECRET);
console.log('  BASE_URL:', process.env.BASE_URL);
console.log('  DASHBOARD_URL:', process.env.DASHBOARD_URL);
console.log('════════════════════════════════════════════════════════');
