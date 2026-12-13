<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import Skeleton from 'primevue/skeleton';
import Tag from 'primevue/tag';
import Textarea from 'primevue/textarea';
import { useToast } from 'primevue/usetoast';
import { attendanceFetch } from '../../api';
import FormField from '../../components/FormField.vue';
import PageHeader from '../../components/PageHeader.vue';
import { leaveTypeLabel } from '../../i18n';
import { useAppBadges } from '../../composables/useAppBadges';
import { navigate } from '../../router';

const toast = useToast();
const badges = useAppBadges();
const data = ref(null);
const loading = ref(true);
const error = ref(null);
const processingId = ref(null);
const approving = ref(null);
const rejecting = ref(null);
const note = ref('');
const noteError = ref('');

async function load() {
    loading.value = true;
    error.value = null;

    try {
        data.value = await attendanceFetch('/leave/approvals');
        badges.state.featureEnabled = Boolean(data.value.feature_enabled);

        if (!data.value.feature_enabled) {
            navigate('/', { replace: true });

            return;
        }

        badges.state.approvalPending = Number(data.value.pending_count || 0);
    } catch (requestError) {
        error.value = requestError.message;
    } finally {
        loading.value = false;
    }
}

function openApprove(request) {
    approving.value = request;
}

async function approve() {
    const request = approving.value;
    processingId.value = request.id;
    try {
        const response = await attendanceFetch(`/leave/${request.id}/approve`, { method: 'POST' });
        toast.add({ severity: 'success', summary: response.message, life: 2800 });
        approving.value = null;
        await load();
    } catch (requestError) {
        toast.add({ severity: 'error', summary: requestError.message, life: 3500 });
    } finally {
        processingId.value = null;
    }
}

function openReject(request) {
    rejecting.value = request;
    note.value = '';
    noteError.value = '';
}

async function reject() {
    processingId.value = rejecting.value.id;
    noteError.value = '';

    try {
        const response = await attendanceFetch(`/leave/${rejecting.value.id}/reject`, {
            method: 'POST',
            body: { note: note.value },
        });
        toast.add({ severity: 'success', summary: response.message, life: 2800 });
        rejecting.value = null;
        await load();
    } catch (requestError) {
        noteError.value = requestError.errors?.note?.[0] || requestError.message;
    } finally {
        processingId.value = null;
    }
}

let refreshTimer = null;

onMounted(async () => {
    await load();
    refreshTimer = window.setInterval(load, 60_000);
});

onBeforeUnmount(() => {
    window.clearInterval(refreshTimer);
});
</script>

<template>
    <PageHeader
        :eyebrow="$t('Persetujuan')"
        :title="$t('Approval cuti')"
        :description="$t('Tinjau pengajuan karyawan yang ditugaskan kepada Anda.')"
    />

    <div v-if="loading" class="space-y-3">
        <Skeleton v-for="index in 3" :key="index" height="9rem" border-radius="1rem" />
    </div>

    <div v-else-if="error" class="panel p-6 text-center">
        <p class="font-bold">{{ $t('Approval belum dapat dimuat') }}</p>
        <p class="mt-1 text-sm text-muted">{{ error }}</p>
        <Button class="mt-4" :label="$t('Coba lagi')" icon="pi pi-refresh" @click="load" />
    </div>

    <div v-else-if="data" class="grid gap-3 lg:grid-cols-2">
        <article v-for="request in data.requests" :key="request.id" class="panel p-5">
            <div class="flex items-start justify-between gap-3">
                <div>
                    <p class="font-extrabold">{{ request.employee.name }}</p>
                    <p class="mt-1 text-xs text-muted">NIP {{ request.employee.nip }} · {{ request.employee.department || '-' }}</p>
                </div>
                <Tag :value="leaveTypeLabel(request.type, request.type_label)" severity="info" rounded />
            </div>
            <div class="mt-4 rounded-xl bg-stone-50 p-3 text-sm">
                <p class="font-bold">{{ request.starts_on }} → {{ request.ends_on }}</p>
                <p class="mt-1 text-xs text-muted">{{ $t('{count} hari kerja', { count: request.total_days }) }}</p>
                <p class="mt-3">{{ request.reason }}</p>
                <p v-if="request.notes" class="mt-2 text-xs text-muted">{{ request.notes }}</p>
            </div>
            <div class="mt-4 flex justify-end gap-2">
                <Button :label="$t('Tolak')" icon="pi pi-times" severity="danger" variant="outlined" @click="openReject(request)" />
                <Button :label="$t('Setujui')" icon="pi pi-check" :loading="processingId === request.id" @click="openApprove(request)" />
            </div>
        </article>

        <div v-if="!data.requests.length" class="panel p-10 text-center lg:col-span-2">
            <i class="pi pi-inbox text-3xl text-stone-300" />
            <p class="mt-3 font-bold">{{ $t('Tidak ada pengajuan pending') }}</p>
            <p class="mt-1 text-sm text-muted">{{ $t('Pengajuan baru akan muncul di sini.') }}</p>
        </div>
    </div>

    <Dialog :visible="Boolean(approving)" modal :header="$t('Setujui pengajuan')" :style="{ width: 'min(94vw, 34rem)' }" @update:visible="(value) => !value && (approving = null)">
        <div v-if="approving" class="space-y-4 pt-2">
            <p class="text-sm leading-relaxed text-ink-soft">
                {{ $t('Setujui {type} untuk {name}?', {
                    type: leaveTypeLabel(approving.type, approving.type_label),
                    name: approving.employee.name,
                }) }}
            </p>
            <div class="flex justify-end gap-2">
                <Button type="button" :label="$t('Batal')" severity="secondary" variant="text" @click="approving = null" />
                <Button :label="$t('Setujui')" icon="pi pi-check" :loading="processingId === approving.id" @click="approve" />
            </div>
        </div>
    </Dialog>

    <Dialog :visible="Boolean(rejecting)" modal :header="$t('Tolak pengajuan')" :style="{ width: 'min(94vw, 34rem)' }" @update:visible="(value) => !value && (rejecting = null)">
        <form class="space-y-4 pt-2" @submit.prevent="reject">
            <FormField :label="$t('Alasan penolakan')" :error="noteError" required>
                <Textarea v-model="note" rows="4" auto-resize fluid />
            </FormField>
            <div class="flex justify-end gap-2">
                <Button type="button" :label="$t('Batal')" severity="secondary" variant="text" @click="rejecting = null" />
                <Button type="submit" :label="$t('Tolak pengajuan')" icon="pi pi-times" severity="danger" :loading="processingId === rejecting?.id" />
            </div>
        </form>
    </Dialog>
</template>
