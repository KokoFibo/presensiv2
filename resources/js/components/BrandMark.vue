<script setup>
defineProps({
    compact: { type: Boolean, default: false },
    tone: { type: String, default: 'light' },
});
</script>

<template>
    <div class="flex items-center gap-3">
        <span class="seal">勤</span>
        <span v-if="!compact" class="leading-tight">
            <span class="block text-sm font-extrabold tracking-[0.18em]" :class="tone === 'dark' ? 'text-ink' : 'text-white'">YIFANG</span>
            <span class="block text-[0.62rem] font-semibold tracking-[0.22em]" :class="tone === 'dark' ? 'text-cinnabar' : 'text-[#e7d4a3]'">PRESENSI</span>
        </span>
    </div>
</template>
