<script setup>
import { reactive, ref } from 'vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import { useToast } from 'primevue/usetoast';
import { apiFetch } from '../../api';
import FormField from '../../components/FormField.vue';
import { t } from '../../i18n';
import { navigate } from '../../router';

const toast = useToast();
const query = new URLSearchParams(window.location.search);
const token = query.get('token') || '';
const form = reactive({
    email: query.get('email') || '',
    password: '',
    password_confirmation: '',
});
const errors = reactive({});
const processing = ref(false);
const complete = ref(false);

async function submit() {
    Object.keys(errors).forEach((key) => delete errors[key]);
    processing.value = true;

    try {
        const payload = await apiFetch('/v1/auth/reset-password', {
            method: 'POST',
            body: { ...form, token },
            auth: false,
        });
        complete.value = true;
        form.password = '';
        form.password_confirmation = '';
        toast.add({ severity: 'success', summary: t('Kata sandi tersimpan'), detail: payload.message, life: 3500 });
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
    <template v-if="complete">
        <div class="mb-5 flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><i class="pi pi-check text-xl" /></div>
        <h1 class="text-[1.8rem] font-extrabold">{{ $t('Kata sandi diperbarui') }}</h1>
        <p class="mt-2 text-sm leading-relaxed text-muted">{{ $t('Semua sesi lama telah dicabut. Masuk kembali menggunakan kata sandi baru.') }}</p>
        <Button class="mt-8" :label="$t('Masuk sekarang')" icon="pi pi-sign-in" fluid size="large" @click="navigate('/login', { replace: true })" />
    </template>

    <template v-else>
        <p class="mb-4 text-[0.68rem] font-bold uppercase tracking-[0.24em] text-cinnabar">{{ $t('Keamanan akun') }}</p>
        <h1 class="text-[1.8rem] font-extrabold">{{ $t('Buat kata sandi baru') }}</h1>
        <p class="mt-2 text-sm leading-relaxed text-muted">{{ $t('Minimal 8 karakter, terdiri dari huruf dan angka.') }}</p>

        <p v-if="!token" class="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{{ $t('Tautan reset tidak lengkap. Minta tautan baru dari halaman lupa kata sandi.') }}</p>

        <form class="mt-7 flex flex-col gap-5" novalidate @submit.prevent="submit">
            <FormField :label="$t('Email')" for="reset-email" :error="errors.email">
                <InputText id="reset-email" v-model="form.email" type="email" inputmode="email" readonly fluid :invalid="!!errors.email" />
            </FormField>
            <FormField :label="$t('Kata sandi baru')" for="new-password" :error="errors.password">
                <Password v-model="form.password" input-id="new-password" autocomplete="new-password" toggle-mask fluid :invalid="!!errors.password" />
            </FormField>
            <FormField :label="$t('Ulangi kata sandi')" for="confirm-password" :error="errors.password_confirmation">
                <Password v-model="form.password_confirmation" input-id="confirm-password" autocomplete="new-password" :feedback="false" toggle-mask fluid />
            </FormField>
            <p v-if="errors.general" class="rounded-xl bg-red-50 p-3 text-xs text-red-700">{{ errors.general }}</p>
            <Button type="submit" :label="$t('Simpan kata sandi')" icon="pi pi-lock" :loading="processing" :disabled="processing || !token" fluid size="large" />
        </form>
    </template>
</template>
