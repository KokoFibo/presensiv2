<script setup>
import { reactive, ref } from 'vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import { useToast } from 'primevue/usetoast';
import { apiFetch } from '../../api';
import FormField from '../../components/FormField.vue';
import { t } from '../../i18n';
import { navigate } from '../../router';

const toast = useToast();
const form = reactive({ email: '' });
const sent = ref(false);
const processing = ref(false);
const error = ref(null);

async function submit() {
    error.value = null;
    processing.value = true;

    try {
        await apiFetch('/v1/auth/forgot-password', {
            method: 'POST',
            body: form,
            auth: false,
        });
        sent.value = true;
    } catch (requestError) {
        error.value = requestError.errors?.email?.[0]
            || requestError.message;
        toast.add({ severity: 'error', summary: t('Gagal mengirim tautan'), detail: error.value, life: 3500 });
    } finally {
        processing.value = false;
    }
}
</script>

<template>
    <template v-if="sent">
        <div class="mb-5 flex size-12 items-center justify-center rounded-full bg-red-100 text-cinnabar"><i class="pi pi-envelope text-xl" /></div>
        <h1 class="text-[1.8rem] font-extrabold">{{ $t('Periksa kotak masuk') }}</h1>
        <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ $t('Jika {email} terdaftar, tautan pengaturan ulang akan dikirim. Tautan berlaku selama 60 menit.', { email: form.email }) }}
        </p>
        <p class="mt-3 rounded-xl bg-stone-50 p-3 text-xs leading-relaxed text-muted">{{ $t('Buka tautan dari perangkat yang sama, lalu buat kata sandi baru di aplikasi Presensi.') }}</p>
        <div class="mt-8 flex flex-col gap-2">
            <Button :label="$t('Kembali ke halaman masuk')" icon="pi pi-arrow-left" severity="secondary" variant="outlined" fluid @click="navigate('/login')" />
            <Button :label="$t('Gunakan email lain')" variant="text" fluid @click="sent = false" />
        </div>
    </template>

    <template v-else>
        <p class="mb-4 text-[0.68rem] font-bold uppercase tracking-[0.24em] text-cinnabar">{{ $t('Pemulihan akun') }}</p>
        <h1 class="text-[1.8rem] font-extrabold">{{ $t('Lupa kata sandi?') }}</h1>
        <p class="mt-2 text-sm leading-relaxed text-muted">{{ $t('Masukkan email akun untuk menerima tautan pengaturan ulang.') }}</p>

        <form class="mt-8 flex flex-col gap-5" novalidate @submit.prevent="submit">
            <FormField :label="$t('Email')" for="email" :error="error">
                <InputText id="email" v-model="form.email" type="email" autocomplete="username" inputmode="email" autofocus fluid :invalid="!!error" />
            </FormField>
            <Button type="submit" :label="$t('Kirim tautan reset')" :loading="processing" :disabled="processing" fluid size="large" />
        </form>
        <p class="mt-8 text-center text-sm">
            <a href="/login" class="font-bold text-cinnabar hover:underline" @click.prevent="navigate('/login')"><i class="pi pi-arrow-left mr-1 text-xs" />{{ $t('Kembali masuk') }}</a>
        </p>
    </template>
</template>
