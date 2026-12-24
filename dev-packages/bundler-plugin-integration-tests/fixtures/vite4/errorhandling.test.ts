import { expect } from "vitest";
import { test } from "./utils";
import { withFakeBugTrackServer } from "../utils";

test(import.meta.url, async ({ runBundler }) => {
  await withFakeBugTrackServer((port) => {
    // Run bundler with fake server - should succeed despite server errors
    runBundler({
      FAKE_BUGTRACK_PORT: port,
      BUGTRACK_HTTP_MAX_RETRIES: "1", // Only retry once to avoid timeout
    });

    // If we get here, the build succeeded (didn't throw)
    expect(true).toBe(true);
  });
});
