<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import Skeleton from 'primevue/skeleton';
import { useToast } from 'primevue/usetoast';
import { apiFetch } from '../../api';
import FormField from '../../components/FormField.vue';
import PageHeader from '../../components/PageHeader.vue';
import { useSession } from '../../composables/useSession';
import { locale, roleLabel, setLocale, supportedLocales, t } from '../../i18n';
import { navigate } from '../../router';

const session = useSession();
const toast = useToast();
const data = ref(null);
const loading = ref(true);
const savingProfile = ref(false);
const savingPassword = ref(false);
const profileErrors = reactive({});
const passwordErrors = reactive({});
const profile = reactive({ name: '', email: '' });
const password = reactive({ current_password: '', password: '', password_confirmation: '' });
const developerContext = computed(() => session.state.developerContext);
const language = computed({
    get: () => locale.value,
    set: setLocale,
});
const languageOptions = computed(() => supportedLocales.map((item) => ({
    ...item,
    label: t(item.label),
})));

async function load() {
    loading.value = true;
    try {
        data.value = await apiFetch('/profile');
        profile.name = data.value.user.name;
        profile.email = data.value.user.email;
    } catch (error) {
        toast.add({ severity: 'error', summary: t('Profil gagal dimuat'), detail: error.message, life: 3500 });
    } finally {
        loading.value = false;
    }
}

async function updateProfile() {
    Object.keys(profileErrors).forEach((key) => delete profileErrors[key]);
    savingProfile.value = true;
    try {
        const response = await apiFetch('/profile', { method: 'PATCH', body: profile });
        session.setUser(response.user);
        toast.add({ severity: 'success', summary: response.message, life: 2600 });
        await load();
    } catch (error) {
        Object.assign(profileErrors, Object.fromEntries(
            Object.entries(error.errors || {}).map(([key, messages]) => [key, messages[0]]),
        ));
        profileErrors.general = profileErrors.general || error.message;
    } finally {
        savingProfile.value = false;
    }
}

async function updatePassword() {
    Object.keys(passwordErrors).forEach((key) => delete passwordErrors[key]);
    savingPassword.value = true;
    try {
        const response = await apiFetch('/profile/password', { method: 'PUT', body: password });
        toast.add({ severity: 'success', summary: response.message, life: 2800 });
        Object.assign(password, { current_password: '', password: '', password_confirmation: '' });
    } catch (error) {
        Object.assign(passwordErrors, Object.fromEntries(
            Object.entries(error.errors || {}).map(([key, messages]) => [key, messages[0]]),
        ));
        passwordErrors.general = passwordErrors.general || error.message;
    } finally {
        savingPassword.value = false;
    }
}

async function logout() {
    await session.logout();
    navigate('/login', { replace: true });
}

onMounted(load);
</script>

<template>
    <PageHeader
        :eyebrow="$t('Akun')"
        :title="developerContext ? $t('Profil karyawan') : $t('Profil saya')"
        :description="developerContext ? $t('Profil karyawan terpilih dalam mode developer.') : $t('Kelola identitas dan keamanan akun Presensi Anda.')"
    />

    <section v-if="developerContext" class="panel mb-4 flex flex-col justify-between gap-3 border-gold/40 bg-amber-50 p-4 sm:flex-row sm:items-center">
        <div>
            <p class="text-[0.64rem] font-bold uppercase tracking-[0.18em] text-amber-800">{{ $t('Mode developer') }}</p>
            <p class="mt-1 text-sm font-semibold">{{ $t('Masuk sebagai {name} · NIP {nip}', { name: developerContext.employee.name, nip: developerContext.employee.nip }) }}</p>
        </div>
        <Button :label="$t('Ganti DB/NIP')" icon="pi pi-user-edit" size="small" severity="warn" @click="navigate('/select-employee')" />
    </section>

    <div v-if="loading" class="grid gap-4 xl:grid-cols-2">
        <Skeleton height="23rem" border-radius="1rem" />
        <Skeleton height="23rem" border-radius="1rem" />
    </div>

    <div v-else-if="data" class="grid gap-4 xl:grid-cols-2">
        <form class="panel p-5 sm:p-6" @submit.prevent="updateProfile">
            <div class="flex items-center gap-3">
                <span class="grid size-12 place-items-center rounded-full bg-gold text-lg font-extrabold text-ink">{{ data.user.initials }}</span>
                <div>
                    <h2 class="panel-title">{{ data.user.name }}</h2>
                    <p class="text-xs text-muted">{{ roleLabel(data.user.role, data.user.role_label) }}</p>
                </div>
            </div>

            <div v-if="data.employee" class="mt-5 rounded-xl border border-line bg-stone-50 p-4 text-sm">
                <p class="font-bold">NIP {{ data.employee.nip }}</p>
                <p class="mt-1 text-xs text-muted">{{ data.employee.jabatan || $t('Karyawan') }} · {{ data.employee.department || $t('Perusahaan') }}</p>
            </div>

            <div class="mt-5 grid gap-4">
                <FormField :label="$t('Nama')" :error="profileErrors.name"><InputText v-model="profile.name" :disabled="!!developerContext" fluid /></FormField>
                <FormField :label="$t('Email')" :error="profileErrors.email"><InputText v-model="profile.email" type="email" inputmode="email" :disabled="!!developerContext" fluid /></FormField>
            </div>
            <p v-if="profileErrors.general" class="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">{{ profileErrors.general }}</p>
            <p v-if="developerContext" class="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                {{ $t('Profil karyawan bersifat hanya-baca saat menggunakan mode developer.') }}
            </p>
            <Button v-if="!developerContext" class="mt-5" type="submit" :label="$t('Simpan profil')" icon="pi pi-check" :loading="savingProfile" :disabled="savingProfile" fluid />
        </form>

        <form v-if="!developerContext" class="panel p-5 sm:p-6" @submit.prevent="updatePassword">
            <h2 class="panel-title">{{ $t('Keamanan') }}</h2>
            <p class="mt-1 text-xs text-muted">{{ $t('Mengubah kata sandi akan mengakhiri sesi pada perangkat lain.') }}</p>
            <div class="mt-5 grid gap-4">
                <FormField :label="$t('Kata sandi saat ini')" :error="passwordErrors.current_password">
                    <Password v-model="password.current_password" :feedback="false" toggle-mask fluid />
                </FormField>
                <FormField :label="$t('Kata sandi baru')" :error="passwordErrors.password">
                    <Password v-model="password.password" toggle-mask fluid />
                </FormField>
                <FormField :label="$t('Ulangi kata sandi')" :error="passwordErrors.password_confirmation">
                    <Password v-model="password.password_confirmation" :feedback="false" toggle-mask fluid />
                </FormField>
            </div>
            <p v-if="passwordErrors.general" class="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">{{ passwordErrors.general }}</p>
            <Button class="mt-5" type="submit" :label="$t('Perbarui kata sandi')" icon="pi pi-lock" :loading="savingPassword" :disabled="savingPassword" fluid />
        </form>

        <section v-else class="panel p-5 sm:p-6">
            <h2 class="panel-title">{{ $t('Keamanan akun developer') }}</h2>
            <p class="mt-2 text-sm leading-relaxed text-muted">
                {{ $t('Dalam mode developer, form password karyawan dinonaktifkan agar kredensial karyawan tidak berubah tanpa sengaja.') }}
            </p>
            <Button class="mt-5" :label="$t('Kembali ke pemilihan karyawan')" icon="pi pi-arrow-left" severity="secondary" variant="outlined" fluid @click="navigate('/select-employee')" />
        </section>
    </div>

    <section class="panel mt-4 p-5 sm:p-6">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h2 class="panel-title">{{ $t('Bahasa') }}</h2>
                <p class="mt-1 text-xs text-muted">{{ $t('Pilih bahasa tampilan aplikasi pada perangkat ini.') }}</p>
            </div>
            <div class="grid w-full gap-2 sm:w-64">
                <label
                    v-for="option in languageOptions"
                    :key="option.value"
                    class="flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition"
                    :class="language === option.value
                        ? 'border-gold bg-amber-50 text-ink'
                        : 'border-line bg-paper text-ink-soft hover:border-gold/60'"
                >
                    <input
                        v-model="language"
                        type="radio"
                        name="language"
                        :value="option.value"
                        class="size-4 accent-cinnabar"
                    >
                    {{ option.label }}
                </label>
            </div>
        </div>
    </section>

    <section class="panel mt-4 flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
            <h2 class="panel-title">{{ $t('Keluar dari perangkat ini') }}</h2>
            <p class="mt-1 text-xs text-muted">{{ $t('Token pada perangkat ini akan dicabut.') }}</p>
        </div>
        <Button :label="$t('Keluar')" icon="pi pi-sign-out" severity="danger" variant="outlined" @click="logout" />
    </section>
</template>
