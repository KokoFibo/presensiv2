<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import Button from 'primevue/button';

const promptEvent = ref(null);
const visible = ref(false);

function beforeInstall(event) {
    event.preventDefault();
    promptEvent.value = event;
    visible.value = localStorage.getItem('presensi.install-dismissed') !== '1';
}

async function install() {
    if (!promptEvent.value) return;
    promptEvent.value.prompt();
    await promptEvent.value.userChoice;
    promptEvent.value = null;
    visible.value = false;
}

function dismiss() {
    visible.value = false;
    localStorage.setItem('presensi.install-dismissed', '1');
}

onMounted(() => window.addEventListener('beforeinstallprompt', beforeInstall));
onBeforeUnmount(() => window.removeEventListener('beforeinstallprompt', beforeInstall));
</script>

<template>
    <div v-if="visible" class="pwa-install fixed inset-x-3 bottom-[5.5rem] z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-gold/40 bg-ink p-3 text-white shadow-xl md:bottom-5 md:left-auto md:right-5 md:mx-0">
        <span class="seal shrink-0">勤</span>
        <p class="min-w-0 flex-1 text-xs leading-relaxed text-[#eadbc3]">Pasang Presensi di layar utama untuk akses lebih cepat.</p>
        <Button label="Pasang" size="small" severity="warn" @click="install" />
        <button type="button" class="p-1 text-[#baa994]" aria-label="Tutup" @click="dismiss"><i class="pi pi-times text-xs" /></button>
    </div>
</template>
