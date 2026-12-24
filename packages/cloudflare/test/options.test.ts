import { GLOBAL_OBJ } from '@bugtrack/core';
import { afterEach, describe, expect, it } from 'vitest';
import { getFinalOptions } from '../src/options';

describe('getFinalOptions', () => {
  it('returns user options when env is not an object', () => {
    const userOptions = { dsn: 'test-dsn', release: 'test-release' };
    const env = 'not-an-object';

    const result = getFinalOptions(userOptions, env);

    expect(result).toEqual({ ...userOptions, _metadata: { optionsSetByUser: ['dsn', 'release'] } });
  });

  it('returns user options when env is null', () => {
    const userOptions = { dsn: 'test-dsn', release: 'test-release' };
    const env = null;

    const result = getFinalOptions(userOptions, env);

    expect(result).toEqual(expect.objectContaining(userOptions));
  });

  it('merges options from env with user options', () => {
    const userOptions = { dsn: 'test-dsn', release: 'user-release' };
    const env = { BUGTRACK_RELEASE: 'env-release' };

    const result = getFinalOptions(userOptions, env);

    expect(result).toEqual(expect.objectContaining({ dsn: 'test-dsn', release: 'user-release' }));
  });

  it('uses user options when BUGTRACK_RELEASE exists but is not a string', () => {
    const userOptions = { dsn: 'test-dsn', release: 'user-release' };
    const env = { BUGTRACK_RELEASE: 123 };

    const result = getFinalOptions(userOptions, env);

    expect(result).toEqual(expect.objectContaining(userOptions));
  });

  it('uses user options when BUGTRACK_RELEASE does not exist', () => {
    const userOptions = { dsn: 'test-dsn', release: 'user-release' };
    const env = { OTHER_VAR: 'some-value' };

    const result = getFinalOptions(userOptions, env);

    expect(result).toEqual(expect.objectContaining(userOptions));
  });

  it('takes user options over env options', () => {
    const userOptions = { dsn: 'test-dsn', release: 'user-release' };
    const env = { BUGTRACK_RELEASE: 'env-release' };

    const result = getFinalOptions(userOptions, env);

    expect(result).toEqual(expect.objectContaining(userOptions));
  });

  it('adds debug from env when user debug is undefined', () => {
    const userOptions = { dsn: 'test-dsn' };
    const env = { BUGTRACK_DEBUG: '1' };

    const result = getFinalOptions(userOptions, env);

    expect(result.debug).toBe(true);
  });

  it('uses BUGTRACK_DSN from env when user dsn is undefined', () => {
    const userOptions = { release: 'user-release' };
    const env = { BUGTRACK_DSN: 'https://key@ingest.bugtrack.io/1' };

    const result = getFinalOptions(userOptions, env);

    expect(result.dsn).toBe('https://key@ingest.bugtrack.io/1');
    expect(result.release).toBe('user-release');
  });

  it('uses BUGTRACK_ENVIRONMENT from env when user environment is undefined', () => {
    const userOptions = { dsn: 'test-dsn' };
    const env = { BUGTRACK_ENVIRONMENT: 'staging' };

    const result = getFinalOptions(userOptions, env);

    expect(result.environment).toBe('staging');
  });

  it('uses BUGTRACK_NAME from env when user serverName is undefined', () => {
    const userOptions = { dsn: 'test-dsn' };
    const env = { BUGTRACK_NAME: 'my-worker' };

    const result = getFinalOptions(userOptions, env);

    expect(result.serverName).toBe('my-worker');
  });

  it('prefers user serverName over env BUGTRACK_NAME', () => {
    const userOptions = { dsn: 'test-dsn', serverName: 'user-server' };
    const env = { BUGTRACK_NAME: 'my-worker' };

    const result = getFinalOptions(userOptions, env);

    expect(result.serverName).toBe('user-server');
  });

  it('uses BUGTRACK_TRACES_SAMPLE_RATE from env when user tracesSampleRate is undefined', () => {
    const userOptions = { dsn: 'test-dsn' };
    const env = { BUGTRACK_TRACES_SAMPLE_RATE: '0.5' };

    const result = getFinalOptions(userOptions, env);

    expect(result.tracesSampleRate).toBe(0.5);
  });

  it('does not use BUGTRACK_TRACES_SAMPLE_RATE from env when it is gibberish', () => {
    const env = { BUGTRACK_TRACES_SAMPLE_RATE: 'ʕっ•ᴥ•ʔっ' };

    const result = getFinalOptions(undefined, env);

    expect(result.tracesSampleRate).toBeUndefined();
  });

  it('prefers user dsn over env BUGTRACK_DSN', () => {
    const userOptions = { dsn: 'user-dsn', release: 'user-release' };
    const env = { BUGTRACK_DSN: 'https://env@ingest.bugtrack.io/1' };

    const result = getFinalOptions(userOptions, env);

    expect(result.dsn).toBe('user-dsn');
  });

  it('ignores BUGTRACK_DSN when not a string', () => {
    const userOptions = { dsn: undefined };
    const env = { BUGTRACK_DSN: 123 };

    const result = getFinalOptions(userOptions, env);

    expect(result.dsn).toBeUndefined();
  });

  describe('CF_VERSION_METADATA', () => {
    it('uses CF_VERSION_METADATA.id as release when no other release is set', () => {
      const userOptions = { dsn: 'test-dsn' };
      const env = { CF_VERSION_METADATA: { id: 'version-123', tag: 'v1.0.0' } };

      const result = getFinalOptions(userOptions, env);

      expect(result).toEqual(expect.objectContaining({ dsn: 'test-dsn', release: 'version-123' }));
    });

    it('prefers BUGTRACK_RELEASE over CF_VERSION_METADATA.id', () => {
      const userOptions = { dsn: 'test-dsn' };
      const env = {
        BUGTRACK_RELEASE: 'env-release',
        CF_VERSION_METADATA: { id: 'version-123' },
      };

      const result = getFinalOptions(userOptions, env);

      expect(result).toEqual(expect.objectContaining({ dsn: 'test-dsn', release: 'env-release' }));
    });

    it('prefers user release over CF_VERSION_METADATA.id', () => {
      const userOptions = { dsn: 'test-dsn', release: 'user-release' };
      const env = { CF_VERSION_METADATA: { id: 'version-123' } };

      const result = getFinalOptions(userOptions, env);

      expect(result).toEqual(expect.objectContaining({ dsn: 'test-dsn', release: 'user-release' }));
    });

    it('prefers user release over both BUGTRACK_RELEASE and CF_VERSION_METADATA.id', () => {
      const userOptions = { dsn: 'test-dsn', release: 'user-release' };
      const env = {
        BUGTRACK_RELEASE: 'env-release',
        CF_VERSION_METADATA: { id: 'version-123' },
      };

      const result = getFinalOptions(userOptions, env);

      expect(result).toEqual(expect.objectContaining({ dsn: 'test-dsn', release: 'user-release' }));
    });

    it('ignores CF_VERSION_METADATA when it is not an object', () => {
      const userOptions = { dsn: 'test-dsn' };
      const env = { CF_VERSION_METADATA: 'not-an-object' };

      const result = getFinalOptions(userOptions, env);

      expect(result).toEqual(expect.objectContaining({ dsn: 'test-dsn', release: undefined }));
    });

    it('ignores CF_VERSION_METADATA when id is not a string', () => {
      const userOptions = { dsn: 'test-dsn' };
      const env = { CF_VERSION_METADATA: { id: 123 } };

      const result = getFinalOptions(userOptions, env);

      expect(result).toEqual(expect.objectContaining({ dsn: 'test-dsn', release: undefined }));
    });

    it('ignores CF_VERSION_METADATA when id is missing', () => {
      const userOptions = { dsn: 'test-dsn' };
      const env = { CF_VERSION_METADATA: { tag: 'v1.0.0' } };

      const result = getFinalOptions(userOptions, env);

      expect(result).toEqual(expect.objectContaining({ dsn: 'test-dsn', release: undefined }));
    });
  });

  describe('injected release', () => {
    afterEach(() => {
      delete GLOBAL_OBJ.BUGTRACK_RELEASE;
    });

    it('uses the release that a bundler plugin injected', () => {
      GLOBAL_OBJ.BUGTRACK_RELEASE = { id: 'injected-release' };

      const result = getFinalOptions({ dsn: 'test-dsn' }, {});

      expect(result).toEqual(expect.objectContaining({ dsn: 'test-dsn', release: 'injected-release' }));
    });

    it('prefers the injected release over CF_VERSION_METADATA.id', () => {
      GLOBAL_OBJ.BUGTRACK_RELEASE = { id: 'injected-release' };

      const result = getFinalOptions({ dsn: 'test-dsn' }, { CF_VERSION_METADATA: { id: 'version-123' } });

      expect(result).toEqual(expect.objectContaining({ dsn: 'test-dsn', release: 'injected-release' }));
    });

    it('prefers BUGTRACK_RELEASE and the user release over the injected release', () => {
      GLOBAL_OBJ.BUGTRACK_RELEASE = { id: 'injected-release' };

      expect(getFinalOptions({ dsn: 'test-dsn' }, { BUGTRACK_RELEASE: 'env-release' }).release).toBe('env-release');
      expect(getFinalOptions({ dsn: 'test-dsn', release: 'user-release' }, {}).release).toBe('user-release');
    });
  });

  describe('BUGTRACK_SPOTLIGHT', () => {
    it('reads BUGTRACK_SPOTLIGHT boolean "true" from env', () => {
      const result = getFinalOptions({}, { BUGTRACK_SPOTLIGHT: 'true' });
      expect(result.spotlight).toBe(true);
    });

    it('reads BUGTRACK_SPOTLIGHT boolean "false" from env', () => {
      const result = getFinalOptions({}, { BUGTRACK_SPOTLIGHT: 'false' });
      expect(result.spotlight).toBe(false);
    });

    it('reads BUGTRACK_SPOTLIGHT URL string from env', () => {
      const result = getFinalOptions({}, { BUGTRACK_SPOTLIGHT: 'http://localhost:9999/stream' });
      expect(result.spotlight).toBe('http://localhost:9999/stream');
    });

    it('user option takes precedence over env', () => {
      const result = getFinalOptions({ spotlight: false }, { BUGTRACK_SPOTLIGHT: 'true' });
      expect(result.spotlight).toBe(false);
    });

    it('user option string takes precedence over env', () => {
      const result = getFinalOptions(
        { spotlight: 'http://custom:1234/stream' },
        { BUGTRACK_SPOTLIGHT: 'http://other:5678/stream' },
      );
      expect(result.spotlight).toBe('http://custom:1234/stream');
    });

    it('returns undefined when BUGTRACK_SPOTLIGHT is not set', () => {
      const result = getFinalOptions({}, { BUGTRACK_DSN: 'test-dsn' });
      expect(result.spotlight).toBeUndefined();
    });

    it('spotlight: true prefers env URL over boolean true', () => {
      const result = getFinalOptions({ spotlight: true }, { BUGTRACK_SPOTLIGHT: 'http://custom:1234/stream' });
      expect(result.spotlight).toBe('http://custom:1234/stream');
    });

    it('spotlight: true stays true when env is boolean "true"', () => {
      const result = getFinalOptions({ spotlight: true }, { BUGTRACK_SPOTLIGHT: 'true' });
      expect(result.spotlight).toBe(true);
    });

    it('spotlight: true stays true when env is not set', () => {
      const result = getFinalOptions({ spotlight: true }, {});
      expect(result.spotlight).toBe(true);
    });
  });
});
