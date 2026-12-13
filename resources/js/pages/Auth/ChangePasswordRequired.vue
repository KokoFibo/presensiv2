<script setup>
import { reactive, ref } from 'vue';
import Button from 'primevue/button';
import Password from 'primevue/password';
import { useToast } from 'primevue/usetoast';
import FormField from '../../components/FormField.vue';
import { useSession } from '../../composables/useSession';
import { t } from '../../i18n';
import { navigate } from '../../router';

const toast = useToast();
const session = useSession();
const processing = ref(false);
const errors = reactive({});
const form = reactive({
    current_password: '',
    password: '',
    password_confirmation: '',
});

async function submit() {
    Object.keys(errors).forEach((key) => delete errors[key]);
    processing.value = true;

    try {
        await session.changePassword(form);
        toast.add({
            severity: 'success',
            summary: t('Password diperbarui'),
            detail: t('Password sementara berhasil diganti.'),
            life: 2800,
        });
        navigate('/', { replace: true });
    } catch (error) {
        Object.assign(errors, Object.fromEntries(
            Object.entries(error.errors || {}).map(([key, messages]) => [key, messages[0]]),
        ));
        errors.general = errors.general || error.message;
    } finally {
        processing.value = false;
    }
}
</script>

<template>
    <div class="mb-5 flex size-12 items-center justify-center rounded-full bg-amber-100 text-cinnabar">
        <i class="pi pi-key text-xl" />
    </div>
    <p class="mb-4 text-[0.68rem] font-bold uppercase tracking-[0.24em] text-cinnabar">{{ $t('Keamanan akun') }}</p>
    <h1 class="text-[1.8rem] font-extrabold">{{ $t('Ganti password sementara') }}</h1>
    <p class="mt-2 text-sm leading-relaxed text-muted">
        {{ $t('Gunakan password yang Anda terima melalui email reinstate, lalu buat password pribadi sebelum membuka data presensi.') }}
    </p>

    <form class="mt-7 flex flex-col gap-5" novalidate @submit.prevent="submit">
        <FormField :label="$t('Password sementara')" :error="errors.current_password">
            <Password v-model="form.current_password" :feedback="false" toggle-mask fluid />
        </FormField>
        <FormField :label="$t('Password baru')" :error="errors.password">
            <Password v-model="form.password" toggle-mask fluid />
        </FormField>
        <FormField :label="$t('Ulangi password baru')" :error="errors.password_confirmation">
            <Password v-model="form.password_confirmation" :feedback="false" toggle-mask fluid />
        </FormField>
        <p v-if="errors.general" class="rounded-xl bg-red-50 p-3 text-xs text-red-700">{{ errors.general }}</p>
        <Button
            type="submit"
            :label="$t('Simpan password baru')"
            icon="pi pi-lock"
            :loading="processing"
            :disabled="processing"
            fluid
            size="large"
        />
    </form>
</template>
