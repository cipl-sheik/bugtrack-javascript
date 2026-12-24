<script lang="ts">
  import * as BugTrack from '@bugtrack/sveltekit';

  async function getBugTrackData() {
    BugTrack.startSpan(
      {
        name: 'Example Frontend Span',
      },
      async () => {
        const res = await fetch('/bugtrack-example');
        if (!res.ok) {
          throw new Error('BugTrack Example Frontend Error');
        }
      },
    );
  }
</script>

<h1>Check Build</h1>

<p>
  This route only exists to check that Typescript definitions and auto instrumentation are working when the project is
  built.
</p>
