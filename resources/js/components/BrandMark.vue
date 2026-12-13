<script setup>
import logoUrl from '../assets/presensi-logo.png';

defineProps({
    compact: { type: Boolean, default: false },
    tone: { type: String, default: 'light' },
});
</script>

<template>
    <div class="flex items-center gap-3">
        <img
            :src="logoUrl"
            alt="Presensi"
            class="shrink-0 rounded-[10px] object-contain"
            :class="compact ? 'size-9' : 'size-10'"
        >
        <span v-if="!compact" class="leading-tight">
            <span class="block text-sm font-extrabold tracking-[0.18em]" :class="tone === 'dark' ? 'text-ink' : 'text-white'">PRESENSI</span>
            <span class="block text-[0.62rem] font-semibold tracking-[0.22em]" :class="tone === 'dark' ? 'text-cinnabar' : 'text-[#8eeaf4]'">PORTAL KARYAWAN</span>
        </span>
    </div>
</template>
