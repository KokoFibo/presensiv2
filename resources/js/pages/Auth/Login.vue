<script setup>
import { reactive, ref } from 'vue';
import Button from 'primevue/button';
import Checkbox from 'primevue/checkbox';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import { useToast } from 'primevue/usetoast';
import FormField from '../../components/FormField.vue';
import { useSession } from '../../composables/useSession';
import { navigate } from '../../router';

const toast = useToast();
const session = useSession();
const remember = ref(true);
const processing = ref(false);
const form = reactive({ email: '', password: '' });
const errors = reactive({ email: null, password: null });

async function submit() {
    errors.email = null;
    errors.password = null;
    processing.value = true;

    try {
        await session.login(form.email, form.password, remember.value);
        navigate('/', { replace: true });
    } catch (error) {
        errors.email = error.errors?.email?.[0] || error.message;
        errors.password = error.errors?.password?.[0] || null;
        toast.add({ severity: 'error', summary: 'Gagal masuk', detail: errors.email, life: 3500 });
        form.password = '';
    } finally {
        processing.value = false;
    }
}
</script>

<template>
    <p class="mb-4 text-[0.68rem] font-bold uppercase tracking-[0.24em] text-cinnabar">Portal karyawan · PWA</p>
    <h1 class="text-[1.9rem] font-extrabold tracking-tight">Selamat datang kembali</h1>
    <p class="mt-2 text-sm leading-relaxed text-muted">Masuk untuk mencatat kehadiran dan melihat riwayat kerja Anda.</p>

    <form class="mt-8 flex flex-col gap-5" novalidate @submit.prevent="submit">
        <FormField label="Email" for="email" :error="errors.email">
            <InputText id="email" v-model="form.email" type="email" autocomplete="username" inputmode="email" autofocus fluid :invalid="!!errors.email" />
        </FormField>

        <FormField label="Kata sandi" for="password" :error="errors.password">
            <Password v-model="form.password" input-id="password" autocomplete="current-password" :feedback="false" toggle-mask fluid :invalid="!!errors.password" />
        </FormField>

        <div class="flex items-center justify-between gap-3">
            <label class="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
                <Checkbox v-model="remember" binary input-id="remember" />
                Ingat perangkat ini
            </label>
            <a href="/forgot-password" class="text-sm font-bold text-cinnabar hover:underline" @click.prevent="navigate('/forgot-password')">Lupa kata sandi?</a>
        </div>

        <Button
            type="submit"
            label="Masuk ke Presensi"
            icon="pi pi-arrow-right"
            icon-pos="right"
            :loading="processing"
            :disabled="processing"
            fluid
            size="large"
        />
    </form>

    <div class="mt-7 rounded-xl border border-line bg-white/70 p-4 text-xs leading-relaxed text-muted">
        Akun dibuat oleh admin. “Ingat perangkat ini” menyimpan sesi 30 hari pada browser. Jika tidak dipilih, sesi berakhir saat tab ditutup.
    </div>
</template>
