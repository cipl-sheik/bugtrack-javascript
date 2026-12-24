import * as bugtrackCore from '@bugtrack/core';
import { Scope } from '@bugtrack/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as nodeLogger from '../../src/logs/exports';

// Mock the core functions
vi.mock('@bugtrack/core', async () => {
  const actual = await vi.importActual('@bugtrack/core');
  return {
    ...actual,
    captureLogEvent: vi.fn(),
  };
});

describe('Node Logger', () => {
  // Use the mocked function
  const mockCaptureLog = vi.mocked(bugtrackCore.captureLogEvent);

  beforeEach(() => {
    // Reset mocks
    mockCaptureLog.mockClear();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Basic logging methods', () => {
    it('should export all log methods', () => {
      expect(nodeLogger.trace).toBeTypeOf('function');
      expect(nodeLogger.debug).toBeTypeOf('function');
      expect(nodeLogger.info).toBeTypeOf('function');
      expect(nodeLogger.warn).toBeTypeOf('function');
      expect(nodeLogger.error).toBeTypeOf('function');
      expect(nodeLogger.fatal).toBeTypeOf('function');
    });

    it('should call captureLogEvent with trace level', () => {
      nodeLogger.trace('Test trace message', { key: 'value' });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'trace',
          message: 'Test trace message',
          attributes: { key: 'value' },
        },
        undefined,
      );
    });

    it('should call captureLogEvent with debug level', () => {
      nodeLogger.debug('Test debug message', { key: 'value' });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'debug',
          message: 'Test debug message',
          attributes: { key: 'value' },
        },
        undefined,
      );
    });

    it('should call captureLogEvent with info level', () => {
      nodeLogger.info('Test info message', { key: 'value' });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'info',
          message: 'Test info message',
          attributes: { key: 'value' },
        },
        undefined,
      );
    });

    it('should call captureLogEvent with warn level', () => {
      nodeLogger.warn('Test warn message', { key: 'value' });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'warn',
          message: 'Test warn message',
          attributes: { key: 'value' },
        },
        undefined,
      );
    });

    it('should call captureLogEvent with error level', () => {
      nodeLogger.error('Test error message', { key: 'value' });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'error',
          message: 'Test error message',
          attributes: { key: 'value' },
        },
        undefined,
      );
    });

    it('should call captureLogEvent with fatal level', () => {
      nodeLogger.fatal('Test fatal message', { key: 'value' });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'fatal',
          message: 'Test fatal message',
          attributes: { key: 'value' },
        },
        undefined,
      );
    });
  });

  describe('Template string logging', () => {
    it('should handle template strings with parameters', () => {
      nodeLogger.info('Hello %s, your balance is %d', ['John', 100], { userId: 123 });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'info',
          message: 'Hello John, your balance is 100',
          attributes: {
            userId: 123,
            'bugtrack.message.template': 'Hello %s, your balance is %d',
            'bugtrack.message.parameter.0': 'John',
            'bugtrack.message.parameter.1': 100,
          },
        },
        undefined,
      );
    });

    it('should handle template strings without additional attributes', () => {
      nodeLogger.debug('User %s logged in from %s', ['Alice', 'mobile']);
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'debug',
          message: 'User Alice logged in from mobile',
          attributes: {
            'bugtrack.message.template': 'User %s logged in from %s',
            'bugtrack.message.parameter.0': 'Alice',
            'bugtrack.message.parameter.1': 'mobile',
          },
        },
        undefined,
      );
    });

    it('should handle parameterized strings with parameters', () => {
      nodeLogger.info(nodeLogger.fmt`Hello ${'John'}, your balance is ${100}`, { userId: 123 });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'info',
          message: expect.objectContaining({
            __bugtrack_template_string__: 'Hello %s, your balance is %s',
            __bugtrack_template_values__: ['John', 100],
          }),
          attributes: {
            userId: 123,
          },
        },
        undefined,
      );
    });

    it('should handle parameterized strings without additional attributes', () => {
      nodeLogger.debug(nodeLogger.fmt`User ${'Alice'} logged in from ${'mobile'}`);
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'debug',
          message: expect.objectContaining({
            __bugtrack_template_string__: 'User %s logged in from %s',
            __bugtrack_template_values__: ['Alice', 'mobile'],
          }),
        },
        undefined,
      );
    });
  });

  describe('scustom cope', () => {
    it('calls captureLogEvent with custom scope for basic log message', () => {
      const customScope = new Scope();
      nodeLogger.debug('User logged in', undefined, { scope: customScope });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'debug',
          message: 'User logged in',
        },
        customScope,
      );
    });

    it('calls captureLogEvent with custom scope for parametrized log message', () => {
      const customScope = new Scope();
      nodeLogger.debug('User %s logged in from %s', ['Alice', 'mobile'], undefined, { scope: customScope });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'debug',
          message: 'User Alice logged in from mobile',
          attributes: {
            'bugtrack.message.template': 'User %s logged in from %s',
            'bugtrack.message.parameter.0': 'Alice',
            'bugtrack.message.parameter.1': 'mobile',
          },
        },
        customScope,
      );
    });

    it('calls captureLogEvent with custom scope for fmt log message', () => {
      const customScope = new Scope();
      nodeLogger.debug(nodeLogger.fmt`User ${'Alice'} logged in from ${'mobile'}`, undefined, { scope: customScope });
      expect(mockCaptureLog).toHaveBeenCalledWith(
        {
          level: 'debug',
          message: expect.objectContaining({
            __bugtrack_template_string__: 'User %s logged in from %s',
            __bugtrack_template_values__: ['Alice', 'mobile'],
          }),
        },
        customScope,
      );
    });
  });
});
