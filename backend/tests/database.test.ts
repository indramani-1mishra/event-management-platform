import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase, getDatabaseStatus } from '../src/config/database';

describe('Database Configuration', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('throws an error when MongoDB URI is missing', async () => {
    await expect(connectDatabase('')).rejects.toThrow('Missing MongoDB connection string');
  });

  it('throws an error when mongoose.connect fails so server startup aborts', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const connectSpy = jest
      .spyOn(mongoose, 'connect')
      .mockRejectedValueOnce(new Error('Atlas authentication failed'));

    await expect(
      connectDatabase('mongodb+srv://user:pass@cluster.mongodb.net/', 'event_management_platform')
    ).rejects.toThrow('Atlas authentication failed');

    expect(connectSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalled();
  });

  it('connects and disconnects cleanly with valid configuration', async () => {
    const connectSpy = jest.spyOn(mongoose, 'connect').mockResolvedValueOnce(mongoose);
    const disconnectSpy = jest.spyOn(mongoose, 'disconnect').mockResolvedValueOnce();

    await expect(
      connectDatabase('mongodb+srv://user:pass@cluster.mongodb.net/', 'event_management_platform')
    ).resolves.toBe(mongoose);

    expect(connectSpy).toHaveBeenCalledWith(
      'mongodb+srv://user:pass@cluster.mongodb.net/',
      expect.objectContaining({
        dbName: 'event_management_platform',
        serverSelectionTimeoutMS: 20000,
      })
    );

    await disconnectDatabase();
    expect(disconnectSpy).not.toHaveBeenCalled();
  });

  it('reports disconnected status when mongoose is not connected', () => {
    const status = getDatabaseStatus();
    expect(status).toEqual({
      state: 'disconnected',
      isConnected: false,
    });
  });
});
