<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import Skeleton from 'primevue/skeleton';
import Tag from 'primevue/tag';
import Textarea from 'primevue/textarea';
import { useToast } from 'primevue/usetoast';
import { attendanceFetch } from '../../api';
import FormField from '../../components/FormField.vue';
import PageHeader from '../../components/PageHeader.vue';
import { leaveStatusLabel, leaveTypeLabel, t } from '../../i18n';
import { useAppBadges } from '../../composables/useAppBadges';

const toast = useToast();
const badges = useAppBadges();
const data = ref(null);
const loading = ref(true);
const dialog = ref(false);
const processing = ref(false);
const pushProcessing = ref(false);
const pushPermission = ref('default');
const pushSubscribed = ref(false);
const error = ref(null);
const errors = reactive({});
const form = reactive({
    type: 'leave',
    starts_on: '',
    ends_on: '',
    reason: '',
    notes: '',
    use_annual_leave: true,
    attachment: null,
});
const canRequest = computed(() => data.value?.can_request !== false);
const pushSupported = computed(() => (
    import.meta.env.PROD
    && 'serviceWorker' in navigator
    && 'PushManager' in window
    && Boolean(data.value?.push_public_key)
));

function statusSeverity(status) {
    return ({
        pending_supervisor: 'warn',
        pending_manager: 'warn',
        pending_hr: 'info',
        approved: 'success',
        rejected: 'danger',
        cancelled: 'secondary',
    }[status] || 'secondary');
}
const statusLabel = (status) => leaveStatusLabel(status);
const leaveTypes = computed(() => (data.value?.types || []).map((type) => ({
    ...type,
    label: leaveTypeLabel(type.value, type.label),
})));

async function load() {
    loading.value = true;
    error.value = null;
    try {
        data.value = await attendanceFetch('/leave');
        badges.state.featureEnabled = Boolean(data.value.feature_enabled);
        badges.markLeaveSeen();
        await refreshPushState();
    } catch (requestError) {
        error.value = requestError.message;
    } finally {
        loading.value = false;
    }
}

async function refreshPushState() {
    if (!pushSupported.value) {
        return;
    }

    pushPermission.value = Notification.permission;

    try {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        pushSubscribed.value = Boolean(subscription);
    } catch {
        pushSubscribed.value = false;
    }
}

function openDialog() {
    Object.keys(errors).forEach((key) => delete errors[key]);
    Object.assign(form, {
        type: 'leave',
        starts_on: '',
        ends_on: '',
        reason: '',
        notes: '',
        use_annual_leave: true,
        attachment: null,
    });
    dialog.value = true;
}

function chooseAttachment(event) {
    form.attachment = event.target.files?.[0] ?? null;
}

async function submit() {
    Object.keys(errors).forEach((key) => delete errors[key]);
    processing.value = true;
    try {
        const body = new FormData();
        for (const [key, value] of Object.entries(form)) {
            if (value !== null && value !== undefined) {
                body.append(
                    key,
                    key === 'use_annual_leave' ? (form.use_annual_leave ? '1' : '0') : value,
                );
            }
        }
        const response = await attendanceFetch('/leave', { method: 'POST', body });
        toast.add({ severity: 'success', summary: response.message, life: 2800 });
        dialog.value = false;
        await load();
    } catch (requestError) {
        Object.assign(errors, Object.fromEntries(
            Object.entries(requestError.errors || {}).map(([key, messages]) => [key, messages[0]]),
        ));
        errors.general = errors.general || requestError.message;
    } finally {
        processing.value = false;
    }
}

function urlBase64ToUint8Array(value) {
    const padding = '='.repeat((4 - (value.length % 4)) % 4);
    const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);

    return Uint8Array.from([...raw].map((character) => character.charCodeAt(0)));
}

async function enablePush() {
    if (Notification.permission === 'denied') {
        pushPermission.value = 'denied';

        return;
    }

    pushProcessing.value = true;
    try {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
            throw new Error(t('Izin notifikasi tidak diberikan.'));
        }

        const registration = await navigator.serviceWorker.getRegistration()
            || await navigator.serviceWorker.register('/sw.js');
        const existing = await registration.pushManager.getSubscription();
        const subscription = existing || await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(data.value.push_public_key),
        });
        await attendanceFetch('/leave/push-subscriptions', {
            method: 'POST',
            body: {
                ...subscription.toJSON(),
                content_encoding: 'aes128gcm',
            },
        });
        pushPermission.value = 'granted';
        pushSubscribed.value = true;
        toast.add({ severity: 'success', summary: t('Notifikasi perangkat diaktifkan.'), life: 2800 });
    } catch (requestError) {
        toast.add({ severity: 'error', summary: t('Notifikasi gagal diaktifkan'), detail: requestError.message, life: 3500 });
    } finally {
        pushProcessing.value = false;
        await refreshPushState();
    }
}

let refreshTimer = null;

watch(() => form.type, (type) => {
    form.use_annual_leave = type === 'leave';
});

onMounted(async () => {
    await load();
    refreshTimer = window.setInterval(load, 60_000);
});

onBeforeUnmount(() => {
    window.clearInterval(refreshTimer);
});
</script>

<template>
    <PageHeader :eyebrow="$t('Pengajuan')" :title="$t('Cuti & izin')" :description="$t('Kirim permintaan dan pantau keputusan admin dari perangkat Anda.')">
        <div class="flex flex-wrap gap-2">
            <Button
                v-if="pushSupported"
                :label="pushSubscribed ? $t('Notifikasi aktif') : $t('Aktifkan notifikasi')"
                :icon="pushSubscribed ? 'pi pi-check-circle' : 'pi pi-bell'"
                severity="secondary"
                variant="outlined"
                :loading="pushProcessing"
                :disabled="pushSubscribed"
                @click="enablePush"
            />
            <Button v-if="canRequest" :label="$t('Ajukan')" icon="pi pi-plus" @click="openDialog" />
        </div>
    </PageHeader>

    <div v-if="loading" class="space-y-3">
        <Skeleton v-for="index in 3" :key="index" height="8rem" border-radius="1rem" />
    </div>

    <div v-else-if="error" class="panel p-6 text-center">
        <p class="font-bold">{{ $t('Pengajuan belum dapat dimuat') }}</p>
        <p class="mt-1 text-sm text-muted">{{ error }}</p>
        <Button class="mt-4" :label="$t('Coba lagi')" icon="pi pi-refresh" @click="load" />
    </div>

    <template v-else-if="data">
        <section
            v-if="pushSupported && (!pushSubscribed || pushPermission !== 'granted')"
            class="panel mb-4 p-4 sm:p-5"
        >
            <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="flex items-start gap-3">
                    <span class="grid size-10 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800">
                        <i class="pi pi-bell" />
                    </span>
                    <div>
                        <p class="font-bold">
                            {{ pushPermission === 'denied' ? $t('Izin notifikasi diblokir') : $t('Aktifkan notifikasi perangkat') }}
                        </p>
                        <p v-if="pushPermission === 'denied'" class="mt-1 text-sm leading-relaxed text-muted">
                            {{ $t('Buka pengaturan situs pada ikon gembok atau kunci di address bar browser, ubah Notifications menjadi Allow, lalu refresh halaman ini.') }}
                        </p>
                        <p v-else class="mt-1 text-sm leading-relaxed text-muted">
                            {{ $t('Izinkan notifikasi agar approval cuti dan hasil pengajuan tetap diterima ketika PWA ditutup.') }}
                        </p>
                    </div>
                </div>
                <Button
                    v-if="pushPermission !== 'denied'"
                    :label="$t('Aktifkan notifikasi')"
                    icon="pi pi-bell"
                    :loading="pushProcessing"
                    @click="enablePush"
                />
            </div>
        </section>
        <div v-if="!data.can_request" class="panel mb-4 border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p class="font-bold">{{ $t('Pengajuan belum tersedia') }}</p>
            <p class="mt-1">{{ data.eligibility_message }}</p>
        </div>
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <article v-for="request in data.requests" :key="request.id" class="panel p-4 sm:p-5">
                <div class="flex items-start justify-between gap-3">
                    <div>
                        <p class="text-base font-extrabold">{{ leaveTypeLabel(request.type, request.type_label) }}</p>
                        <p class="mt-1 text-xs text-muted">{{ request.starts_on }} → {{ request.ends_on }}</p>
                    </div>
                    <Tag :value="statusLabel(request.status)" :severity="statusSeverity(request.status)" rounded />
                </div>
                <p class="mt-4 line-clamp-2 text-sm leading-relaxed text-ink-soft">{{ request.reason }}</p>
                <div class="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
                    <span>{{ $t('{count} hari', { count: request.total_days }) }}</span>
                    <span v-if="request.review_note" class="max-w-[65%] truncate" :title="request.review_note">{{ request.review_note }}</span>
                </div>
            </article>
            <div v-if="!data.requests.length" class="panel p-10 text-center md:col-span-2 xl:col-span-3">
                <i class="pi pi-calendar text-3xl text-stone-300" />
                <p class="mt-3 font-bold">{{ $t('Belum ada pengajuan') }}</p>
                <p class="mt-1 text-sm text-muted">{{ $t('Pengajuan cuti, sakit, atau izin akan muncul di sini.') }}</p>
                <Button v-if="canRequest" class="mt-5" :label="$t('Buat pengajuan pertama')" icon="pi pi-plus" @click="openDialog" />
            </div>
        </div>
    </template>

    <Dialog v-model:visible="dialog" :header="$t('Ajukan cuti atau izin')" modal :style="{ width: 'min(94vw, 34rem)' }">
        <form class="grid gap-4 pt-2 sm:grid-cols-2" @submit.prevent="submit">
            <FormField :label="$t('Jenis')" :error="errors.type" class="sm:col-span-2">
                <Select v-model="form.type" :options="leaveTypes" option-label="label" option-value="value" fluid />
            </FormField>
            <FormField :label="$t('Tanggal mulai')" :error="errors.starts_on">
                <InputText v-model="form.starts_on" type="date" fluid />
            </FormField>
            <FormField :label="$t('Tanggal selesai')" :error="errors.ends_on">
                <InputText v-model="form.ends_on" type="date" fluid />
            </FormField>
            <FormField :label="$t('Alasan')" :error="errors.reason" class="sm:col-span-2">
                <Textarea v-model="form.reason" rows="3" auto-resize fluid />
            </FormField>
            <FormField :label="$t('Catatan tambahan')" :error="errors.notes" class="sm:col-span-2" :hint="$t('Opsional')">
                <Textarea v-model="form.notes" rows="3" auto-resize fluid />
            </FormField>
            <label class="flex items-center gap-3 rounded-xl border border-line p-3 sm:col-span-2">
                <input v-model="form.use_annual_leave" type="checkbox">
                <span class="text-sm">{{ $t('Gunakan saldo cuti tahunan bila tersedia.') }}</span>
            </label>
            <FormField :label="$t('Lampiran')" :error="errors.attachment" class="sm:col-span-2" :hint="$t('Opsional. JPG, PNG, atau PDF maksimal 5 MB.')">
                <input type="file" accept=".jpg,.jpeg,.png,.pdf" class="block w-full text-sm" @change="chooseAttachment">
            </FormField>
            <p v-if="errors.general" class="rounded-xl bg-red-50 p-3 text-xs text-red-700 sm:col-span-2">{{ errors.general }}</p>
            <div class="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" :label="$t('Batal')" severity="secondary" variant="text" @click="dialog = false" />
                <Button type="submit" :label="$t('Kirim pengajuan')" icon="pi pi-send" :loading="processing" :disabled="processing || !canRequest" />
            </div>
        </form>
    </Dialog>
</template>
