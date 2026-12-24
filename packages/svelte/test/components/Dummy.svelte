<script>
  import { onMount, beforeUpdate, afterUpdate } from 'svelte';
  import * as BugTrack from '../../src/index';

  // Pass options to trackComponent as props of this component
  // oxlint-disable-next-line no-unassigned-vars
  export let options;

  BugTrack.trackComponent(options);
</script>

<h1>Hi, I'm a dummy component for testing</h1>
