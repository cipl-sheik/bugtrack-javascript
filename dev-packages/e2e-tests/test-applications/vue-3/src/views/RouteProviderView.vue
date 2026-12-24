<script setup lang="ts">
import * as BugTrack from '@bugtrack/vue';
import { onMounted, ref } from 'vue';

const route = ref<string>();

onMounted(() => {
  route.value = BugTrack.resolveCurrentRoute() ?? 'unresolved';
});
</script>

<template>
  <div id="resolved-route">{{ route }}</div>
</template>
