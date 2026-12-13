<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import Button from 'primevue/button';
import { t } from '../i18n';

const promptEvent = ref(null);
const visible = ref(false);
const showGuide = ref(false);
let displayModeMedia = null;

function isInstalled() {
    return window.matchMedia('(display-mode: standalone)').matches
        || window.navigator.standalone === true;
}

function evaluateInstallState() {
    if (isInstalled()) {
        visible.value = false;
        promptEvent.value = null;
        return;
    }

    visible.value = true;
}

function beforeInstall(event) {
    event.preventDefault();
    promptEvent.value = event;
    showGuide.value = false;
    evaluateInstallState();
}

async function install() {
    if (!promptEvent.value) {
        showGuide.value = !showGuide.value;
        return;
    }

    promptEvent.value.prompt();
    const choice = await promptEvent.value.userChoice;
    promptEvent.value = null;

    if (choice.outcome === 'accepted') {
        visible.value = false;
    } else {
        showGuide.value = true;
    }
}

function dismiss() {
    visible.value = false;
}

function installed() {
    visible.value = false;
    promptEvent.value = null;
}

onMounted(() => {
    evaluateInstallState();
    displayModeMedia = window.matchMedia('(display-mode: standalone)');
    displayModeMedia.addEventListener?.('change', evaluateInstallState);
    window.addEventListener('beforeinstallprompt', beforeInstall);
    window.addEventListener('appinstalled', installed);
});

onBeforeUnmount(() => {
    displayModeMedia?.removeEventListener?.('change', evaluateInstallState);
    window.removeEventListener('beforeinstallprompt', beforeInstall);
    window.removeEventListener('appinstalled', installed);
});
</script>

<template>
    <div v-if="visible" class="pwa-install fixed inset-x-3 bottom-[5.5rem] z-40 mx-auto max-w-md md:bottom-5 md:left-auto md:right-5 md:mx-0">
        <div class="flex items-center gap-3 rounded-2xl border border-gold/40 bg-ink p-3 text-white shadow-xl">
            <span class="seal shrink-0">勤</span>
            <p class="min-w-0 flex-1 text-xs leading-relaxed text-[#eadbc3]">
                {{ t('Pasang Presensi di perangkat ini untuk akses lebih cepat dan notifikasi yang lebih andal.') }}
            </p>
            <Button
                :label="promptEvent ? t('Pasang') : t('Cara pasang')"
                size="small"
                severity="warn"
                @click="install"
            />
            <button type="button" class="p-1 text-[#baa994]" :aria-label="t('Tutup')" @click="dismiss">
                <i class="pi pi-times text-xs" />
            </button>
        </div>

        <div v-if="showGuide" class="mt-2 rounded-xl border border-line bg-paper p-3 text-xs leading-relaxed text-ink-soft shadow-lg">
            <p class="font-bold text-ink">{{ t('Cara memasang PWA') }}</p>
            <p class="mt-1"><strong>{{ t('Chrome/Edge PC:') }}</strong> {{ t('ikon install pada address bar atau menu browser → Install app.') }}</p>
            <p><strong>{{ t('Android:') }}</strong> {{ t('menu ⋮ → Install app / Add to Home screen.') }}</p>
            <p><strong>{{ t('iPhone/iPad:') }}</strong> {{ t('Safari → Share → Add to Home Screen.') }}</p>
        </div>
    </div>
</template>
