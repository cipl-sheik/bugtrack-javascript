<script setup lang="ts">
import * as BugTrack from '@bugtrack/nuxt';
import { onMounted, ref } from 'vue';

const route = ref<string>();

onMounted(() => {
  route.value = BugTrack.resolveCurrentRoute() ?? 'unresolved';
});
</script>

<template>
  <div id="resolved-route">{{ route }}</div>
</template>
