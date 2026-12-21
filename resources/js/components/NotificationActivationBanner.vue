<script setup>
import { computed, ref, watch } from 'vue';
import Button from 'primevue/button';
import { t } from '../i18n';
import { usePushNotifications } from '../composables/usePushNotifications';
import { useSession } from '../composables/useSession';

const session = useSession();
const push = usePushNotifications();

function storageKey() {
    const user = session.state.user;

    return user ? `presensi.notification_prompt_dismissed:${user.db_code}:${user.nip}` : null;
}

function wasDismissed() {
    const key = storageKey();

    if (!key) {
        return false;
    }

    try {
        return localStorage.getItem(key) === '1';
    } catch {
        return false;
    }
}

const dismissed = ref(wasDismissed());
const blocked = computed(() => push.state.permission === 'denied');
const visible = computed(() => (
    push.state.ready
    && push.state.supported
    && !dismissed.value
    && (blocked.value || !push.state.subscribed || push.state.permission !== 'granted')
));

watch(
    () => [session.state.user?.db_code, session.state.user?.nip],
    () => {
        dismissed.value = wasDismissed();
    },
);

function dismiss() {
    dismissed.value = true;
    const key = storageKey();

    if (key) {
        try {
            localStorage.setItem(key, '1');
        } catch {
            // Dismissal still applies for the current view.
        }
    }
}
</script>

<template>
    <section
        v-if="visible"
        class="panel mb-4 border-cinnabar/20 p-4 shadow-sm sm:p-5"
        aria-live="polite"
    >
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div class="flex min-w-0 flex-1 items-start gap-3">
                <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eaf5ff] text-cinnabar">
                    <i class="pi pi-bell" />
                </span>
                <div class="min-w-0 flex-1">
                    <p class="font-bold text-ink">
                        {{ t(blocked ? 'Izin notifikasi diblokir' : 'Aktifkan notifikasi perangkat') }}
                    </p>
                    <p class="mt-1 text-sm leading-relaxed text-muted">
                        {{
                            blocked
                                ? t('Buka pengaturan situs pada ikon gembok atau kunci di address bar browser, ubah Notifications menjadi Allow, lalu refresh halaman ini.')
                                : t('Izinkan notifikasi agar approval cuti dan hasil pengajuan tetap diterima ketika PWA ditutup.')
                        }}
                    </p>
                    <p v-if="push.state.error" class="mt-2 text-xs font-semibold text-red-700">
                        {{ push.state.error }}
                    </p>
                </div>
            </div>
            <div class="flex shrink-0 items-center gap-2 self-end sm:self-auto">
                <Button
                    v-if="!blocked"
                    :label="t('Aktifkan notifikasi')"
                    icon="pi pi-bell"
                    size="small"
                    :loading="push.state.processing"
                    @click="push.activate"
                />
                <button
                    type="button"
                    class="grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-stone-100"
                    :aria-label="t('Tutup')"
                    @click="dismiss"
                >
                    <i class="pi pi-times text-xs" />
                </button>
            </div>
        </div>
    </section>
</template>
