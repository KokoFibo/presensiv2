<script setup>
defineProps({
    label: { type: String, required: true },
    for: { type: String, default: undefined },
    error: { type: String, default: null },
    hint: { type: String, default: null },
});
</script>

<template>
    <label class="flex flex-col gap-2" :for="$props.for">
        <span class="text-sm font-semibold text-ink">{{ label }}</span>
        <slot />
        <small v-if="error" class="text-xs font-medium text-red-700">{{ error }}</small>
        <small v-else-if="hint" class="text-xs text-muted">{{ hint }}</small>
    </label>
</template>
