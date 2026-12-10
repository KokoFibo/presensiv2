<script setup>
import { onMounted, reactive, ref } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import Skeleton from 'primevue/skeleton';
import Tag from 'primevue/tag';
import Textarea from 'primevue/textarea';
import { useToast } from 'primevue/usetoast';
import { apiFetch } from '../../api';
import FormField from '../../components/FormField.vue';
import PageHeader from '../../components/PageHeader.vue';

const toast = useToast();
const data = ref(null);
const loading = ref(true);
const dialog = ref(false);
const processing = ref(false);
const error = ref(null);
const errors = reactive({});
const form = reactive({
    type: 'leave',
    starts_on: '',
    ends_on: '',
    reason: '',
    notes: '',
});

function statusSeverity(status) {
    return ({ pending: 'warn', approved: 'success', rejected: 'danger' }[status] || 'secondary');
}
const statusLabel = (status) => ({ pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' }[status] || status);

async function load() {
    loading.value = true;
    error.value = null;
    try {
        data.value = await apiFetch('/leave');
    } catch (requestError) {
        error.value = requestError.message;
    } finally {
        loading.value = false;
    }
}

function openDialog() {
    Object.keys(errors).forEach((key) => delete errors[key]);
    Object.assign(form, { type: 'leave', starts_on: '', ends_on: '', reason: '', notes: '' });
    dialog.value = true;
}

async function submit() {
    Object.keys(errors).forEach((key) => delete errors[key]);
    processing.value = true;
    try {
        const response = await apiFetch('/leave', { method: 'POST', body: form });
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

onMounted(load);
</script>

<template>
    <PageHeader eyebrow="Pengajuan" title="Cuti & izin" description="Kirim permintaan dan pantau keputusan admin dari perangkat Anda.">
        <Button label="Ajukan" icon="pi pi-plus" @click="openDialog" />
    </PageHeader>

    <div v-if="loading" class="space-y-3">
        <Skeleton v-for="index in 3" :key="index" height="8rem" border-radius="1rem" />
    </div>

    <div v-else-if="error" class="panel p-6 text-center">
        <p class="font-bold">Pengajuan belum dapat dimuat</p>
        <p class="mt-1 text-sm text-muted">{{ error }}</p>
        <Button class="mt-4" label="Coba lagi" icon="pi pi-refresh" @click="load" />
    </div>

    <template v-else-if="data">
        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <article v-for="request in data.requests" :key="request.id" class="panel p-4 sm:p-5">
                <div class="flex items-start justify-between gap-3">
                    <div>
                        <p class="text-base font-extrabold">{{ request.type_label }}</p>
                        <p class="mt-1 text-xs text-muted">{{ request.starts_on }} → {{ request.ends_on }}</p>
                    </div>
                    <Tag :value="statusLabel(request.status)" :severity="statusSeverity(request.status)" rounded />
                </div>
                <p class="mt-4 line-clamp-2 text-sm leading-relaxed text-ink-soft">{{ request.reason }}</p>
                <div class="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
                    <span>{{ request.total_days }} hari</span>
                    <span v-if="request.review_note" class="max-w-[65%] truncate" :title="request.review_note">{{ request.review_note }}</span>
                </div>
            </article>
            <div v-if="!data.requests.length" class="panel p-10 text-center md:col-span-2 xl:col-span-3">
                <i class="pi pi-calendar text-3xl text-stone-300" />
                <p class="mt-3 font-bold">Belum ada pengajuan</p>
                <p class="mt-1 text-sm text-muted">Pengajuan cuti, sakit, atau izin akan muncul di sini.</p>
                <Button class="mt-5" label="Buat pengajuan pertama" icon="pi pi-plus" @click="openDialog" />
            </div>
        </div>
    </template>

    <Dialog v-model:visible="dialog" header="Ajukan cuti atau izin" modal :style="{ width: 'min(94vw, 34rem)' }">
        <form class="grid gap-4 pt-2 sm:grid-cols-2" @submit.prevent="submit">
            <FormField label="Jenis" :error="errors.type" class="sm:col-span-2">
                <Select v-model="form.type" :options="data?.types || []" option-label="label" option-value="value" fluid />
            </FormField>
            <FormField label="Tanggal mulai" :error="errors.starts_on">
                <InputText v-model="form.starts_on" type="date" fluid />
            </FormField>
            <FormField label="Tanggal selesai" :error="errors.ends_on">
                <InputText v-model="form.ends_on" type="date" fluid />
            </FormField>
            <FormField label="Alasan" :error="errors.reason" class="sm:col-span-2">
                <Textarea v-model="form.reason" rows="3" auto-resize fluid />
            </FormField>
            <FormField label="Catatan tambahan" :error="errors.notes" class="sm:col-span-2" hint="Opsional">
                <Textarea v-model="form.notes" rows="3" auto-resize fluid />
            </FormField>
            <p v-if="errors.general" class="rounded-xl bg-red-50 p-3 text-xs text-red-700 sm:col-span-2">{{ errors.general }}</p>
            <div class="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" label="Batal" severity="secondary" variant="text" @click="dialog = false" />
                <Button type="submit" label="Kirim pengajuan" icon="pi pi-send" :loading="processing" :disabled="processing" />
            </div>
        </form>
    </Dialog>
</template>
