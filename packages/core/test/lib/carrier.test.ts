import { describe, expect, it } from 'vitest';
import { getBugTrackCarrier } from '../../src/carrier';
import { SDK_VERSION } from '../../src/utils/version';

describe('getBugTrackCarrier', () => {
  describe('base case (one SDK)', () => {
    it('populates the default bugtrack carrier object if it does not exist', () => {
      const globalObject = {};
      const bugtrackCarrier = getBugTrackCarrier(globalObject);

      expect(bugtrackCarrier).toEqual({});

      expect(globalObject).toEqual({
        __BUGTRACK__: {
          version: SDK_VERSION,
          [SDK_VERSION]: {},
        },
      });
    });

    it('returns the existing bugtrack carrier object if it already exists', () => {
      const originalGlobalObject = {
        __BUGTRACK__: {
          version: SDK_VERSION,
          [SDK_VERSION]: {
            acs: {},
          },
        },
      };

      const globalObject = { ...originalGlobalObject };
      // @ts-expect-error - this is just a test object, not passing a full ACS
      const bugtrackCarrier = getBugTrackCarrier(globalObject);

      expect(bugtrackCarrier).toEqual({
        acs: {},
      });

      expect(globalObject).toStrictEqual(originalGlobalObject);
    });
  });

  describe('multiple (older) SDKs', () => {
    it("returns the version of the bugtrack carrier object of the SDK's version rather than the one set in .version", () => {
      const bugtrackCarrier = getBugTrackCarrier({
        // @ts-expect-error - this is just a test object
        __BUGTRACK__: {
          version: '8.0.0', // another SDK set this
          '8.0.0': {
            stack: {},
          },
          [SDK_VERSION]: {
            acs: {},
          },
          hub: {},
        },
      });

      expect(bugtrackCarrier).toEqual({
        acs: {},
      });
    });

    it("doesn't overwrite the .version property if it's already set and creates a new global bugtrack carrier for the SDK version if not set yet", () => {
      const globalObject = {
        __BUGTRACK__: {
          version: '8.0.0' as const,
          '8.0.0': {
            // and this object
            acs: {},
          },
        },
      };

      // @ts-expect-error - this is just a test object, no need to pass a hub
      const bugtrackCarrier = getBugTrackCarrier(globalObject);

      expect(bugtrackCarrier).toEqual({});

      expect(globalObject).toEqual({
        __BUGTRACK__: {
          version: '8.0.0',
          '8.0.0': {
            acs: {},
          },
          [SDK_VERSION]: {},
        },
      });
    });
  });
});
