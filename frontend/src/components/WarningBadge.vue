<template>
  <div 
    v-if="warning && warning.level !== 'normal'"
    :class="[
      'inline-flex items-center px-2 py-1 rounded text-xs font-semibold transition-all duration-200',
      badgeClasses
    ]"
    :title="warning.message"
  >
    <span class="mr-1">{{ warning.icon }}</span>
    <span>{{ warning.percentage }}</span>
  </div>
</template>

<script>
import { computed } from 'vue';

export default {
  name: 'WarningBadge',
  props: {
    warning: {
      type: Object,
      required: true,
      validator: (value) => {
        return value.level && value.severity !== undefined;
      }
    }
  },
  setup(props) {
    const badgeClasses = computed(() => {
      const { level } = props.warning;
      
      switch (level) {
        case 'critical':
          return 'bg-red-500 bg-opacity-20 text-red-400 border border-red-500';
        case 'warning':
          return 'bg-yellow-500 bg-opacity-20 text-yellow-400 border border-yellow-500';
        default:
          return 'bg-green-500 bg-opacity-20 text-green-400 border border-green-500';
      }
    });

    return {
      badgeClasses
    };
  }
};
</script>

<style scoped>
/* Add pulse animation for critical warnings */
.bg-red-500 {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}
</style>
