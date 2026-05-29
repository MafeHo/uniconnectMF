import { describe, test, expect, jest, beforeEach, beforeAll, afterAll } from '@jest/globals';
import { AuthController } from '../../../src/infrastructure/http/controllers/authController';
import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { TestDB } from '../../../../../test-helpers/test-db';
import { DataSource } from 'typeorm';

jest.mock('bcrypt', () => ({
  hash: jest.fn<any>().mockResolvedValue('hashed_password'),
  compare: jest.fn<any>().mockResolvedValue(true),
}));

jest.mock('jsonwebtoken', () => ({
  sign: jest.fn<any>().mockReturnValue('mocked_token'),
  decode: jest.fn<any>().mockReturnValue({ exp: 9999999999, id_user: 1 }),
}));

describe('Auth Controller', () => {
  let dataSource: DataSource;
  let controller: AuthController;
  let mockReq: Partial<Request> & { user?: any; cookies?: any };
  let mockRes: Partial<Response>;

  beforeAll(async () => {
    dataSource = await TestDB.connect();
  });

  beforeEach(async () => {
    await TestDB.clearTables(dataSource);
    controller = new AuthController();

    mockRes = {
      status: jest.fn<any>().mockReturnThis(),
      json: jest.fn<any>(),
      cookie: jest.fn<any>(),
      clearCookie: jest.fn<any>(),
    };

    mockReq = {
      body: {},
      cookies: {},
      headers: {},
    };

    jest.clearAllMocks();
  });

  afterAll(async () => {
    await TestDB.disconnect(dataSource);
  });

  describe('checkSession', () => {
    test('Debe retornar 401 si no hay usuario en req', async () => {
      await controller.checkSession(mockReq as any, mockRes as Response);
      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'No autenticado' });
    });

    test('Debe retornar 404 si el usuario no existe en DB', async () => {
      (mockReq as any).user = { id_user: 99999 };
      await controller.checkSession(mockReq as any, mockRes as Response);
      expect(mockRes.status).toHaveBeenCalledWith(404);
    });

    test('Debe retornar el usuario si existe', async () => {
      const user = await TestDB.createUserFixture({
        full_name: 'Test User',
        email: 'testcheck@ucaldas.edu.co',
      });
      (mockReq as any).user = { id_user: user.id_user };
      await controller.checkSession(mockReq as any, mockRes as Response);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          full_name: 'Test User',
          email: 'testcheck@ucaldas.edu.co',
        })
      );
    });
  });

  describe('login', () => {
    test('Debe retornar 401 si el email no existe', async () => {
      mockReq.body = { email: 'nonexistent@ucaldas.edu.co', password: 'password123' };
      await controller.login(mockReq as any, mockRes as Response);
      expect(mockRes.status).toHaveBeenCalledWith(401);
    });

    test('Debe retornar 401 si la contraseña es incorrecta', async () => {
      await TestDB.createUserFixture({
        full_name: 'Test User',
        email: 'testlogin@ucaldas.edu.co',
        password_hash: 'hashed_password',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(false);
      mockReq.body = { email: 'testlogin@ucaldas.edu.co', password: 'wrong' };
      await controller.login(mockReq as any, mockRes as Response);
      expect(mockRes.status).toHaveBeenCalledWith(401);
    });

    test('Debe hacer login correctamente y retornar token', async () => {
      await TestDB.createUserFixture({
        full_name: 'Test User',
        email: 'testlogin2@ucaldas.edu.co',
        password_hash: 'hashed_password',
      });
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(true);
      mockReq.body = { email: 'testlogin2@ucaldas.edu.co', password: 'password123' };
      await controller.login(mockReq as any, mockRes as Response);
      expect(mockRes.cookie).toHaveBeenCalledWith('uniconnect_token', 'mocked_token', expect.any(Object));
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({ token: 'mocked_token' })
      );
    });
  });

  describe('register', () => {
    test('Debe fallar si el correo no es de @ucaldas.edu.co', async () => {
      mockReq.body = { email: 'test@gmail.com', password: 'password123', displayName: 'Test User' };
      await controller.register(mockReq as any, mockRes as Response);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Dominio de correo no permitido' });
    });

    test('Debe registrar y retornar token', async () => {
      mockReq.body = { email: 'newuser@ucaldas.edu.co', password: 'password123', displayName: 'New User' };
      await controller.register(mockReq as any, mockRes as Response);
      expect(mockRes.cookie).toHaveBeenCalledWith('uniconnect_token', 'mocked_token', expect.any(Object));
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({ token: 'mocked_token' })
      );
    });

    test('Debe fallar si el email ya está registrado', async () => {
      await TestDB.createUserFixture({
        full_name: 'Existing',
        email: 'existing@ucaldas.edu.co',
      });
      mockReq.body = { email: 'existing@ucaldas.edu.co', password: 'password123', displayName: 'Dup' };
      await controller.register(mockReq as any, mockRes as Response);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });
  });

  describe('logout', () => {
    test('Debe retornar 400 si no hay token', async () => {
      await controller.logout(mockReq as any, mockRes as Response);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });

    test('Debe agregar token al blacklist y retornar éxito', async () => {
      mockReq.cookies = { uniconnect_token: 'some_token_value' };
      await controller.logout(mockReq as any, mockRes as Response);
      expect(mockRes.clearCookie).toHaveBeenCalledWith('uniconnect_token');
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Logout exitoso' });
    });
  });
});
