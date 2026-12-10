<script setup>
defineProps({
    eyebrow: { type: String, default: null },
    title: { type: String, required: true },
    description: { type: String, default: null },
});
</script>

<template>
    <div class="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
            <p v-if="eyebrow" class="mb-1 text-[0.68rem] font-bold uppercase tracking-[0.22em] text-cinnabar">{{ eyebrow }}</p>
            <h1 class="text-[1.65rem] font-extrabold sm:text-[1.9rem]">{{ title }}</h1>
            <p v-if="description" class="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{{ description }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
            <slot />
        </div>
    </div>
</template>
