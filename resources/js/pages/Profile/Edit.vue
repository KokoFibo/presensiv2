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

async function load() {
    loading.value = true;
    try {
        data.value = await apiFetch('/profile');
        profile.name = data.value.user.name;
        profile.email = data.value.user.email;
    } catch (error) {
        toast.add({ severity: 'error', summary: 'Profil gagal dimuat', detail: error.message, life: 3500 });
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
        eyebrow="Akun"
        :title="developerContext ? 'Profil karyawan' : 'Profil saya'"
        :description="developerContext ? 'Profil karyawan terpilih dalam mode developer.' : 'Kelola identitas dan keamanan akun Presensi Anda.'"
    />

    <section v-if="developerContext" class="panel mb-4 flex flex-col justify-between gap-3 border-gold/40 bg-amber-50 p-4 sm:flex-row sm:items-center">
        <div>
            <p class="text-[0.64rem] font-bold uppercase tracking-[0.18em] text-amber-800">Mode developer</p>
            <p class="mt-1 text-sm font-semibold">Masuk sebagai {{ developerContext.employee.name }} · NIP {{ developerContext.employee.nip }}</p>
        </div>
        <Button label="Ganti DB/NIP" icon="pi pi-user-edit" size="small" severity="warn" @click="navigate('/select-employee')" />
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
                    <p class="text-xs text-muted">{{ data.user.role_label }}</p>
                </div>
            </div>

            <div v-if="data.employee" class="mt-5 rounded-xl border border-line bg-stone-50 p-4 text-sm">
                <p class="font-bold">NIP {{ data.employee.nip }}</p>
                <p class="mt-1 text-xs text-muted">{{ data.employee.jabatan || 'Karyawan' }} · {{ data.employee.department || 'Yifang' }}</p>
            </div>

            <div class="mt-5 grid gap-4">
                <FormField label="Nama" :error="profileErrors.name"><InputText v-model="profile.name" :disabled="!!developerContext" fluid /></FormField>
                <FormField label="Email" :error="profileErrors.email"><InputText v-model="profile.email" type="email" inputmode="email" :disabled="!!developerContext" fluid /></FormField>
            </div>
            <p v-if="profileErrors.general" class="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">{{ profileErrors.general }}</p>
            <p v-if="developerContext" class="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                Profil karyawan bersifat hanya-baca saat menggunakan mode developer.
            </p>
            <Button v-if="!developerContext" class="mt-5" type="submit" label="Simpan profil" icon="pi pi-check" :loading="savingProfile" :disabled="savingProfile" fluid />
        </form>

        <form v-if="!developerContext" class="panel p-5 sm:p-6" @submit.prevent="updatePassword">
            <h2 class="panel-title">Keamanan</h2>
            <p class="mt-1 text-xs text-muted">Mengubah kata sandi akan mengakhiri sesi pada perangkat lain.</p>
            <div class="mt-5 grid gap-4">
                <FormField label="Kata sandi saat ini" :error="passwordErrors.current_password">
                    <Password v-model="password.current_password" :feedback="false" toggle-mask fluid />
                </FormField>
                <FormField label="Kata sandi baru" :error="passwordErrors.password">
                    <Password v-model="password.password" toggle-mask fluid />
                </FormField>
                <FormField label="Ulangi kata sandi" :error="passwordErrors.password_confirmation">
                    <Password v-model="password.password_confirmation" :feedback="false" toggle-mask fluid />
                </FormField>
            </div>
            <p v-if="passwordErrors.general" class="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">{{ passwordErrors.general }}</p>
            <Button class="mt-5" type="submit" label="Perbarui kata sandi" icon="pi pi-lock" :loading="savingPassword" :disabled="savingPassword" fluid />
        </form>

        <section v-else class="panel p-5 sm:p-6">
            <h2 class="panel-title">Keamanan akun developer</h2>
            <p class="mt-2 text-sm leading-relaxed text-muted">
                Dalam mode developer, form password karyawan dinonaktifkan agar kredensial karyawan tidak berubah tanpa sengaja.
            </p>
            <Button class="mt-5" label="Kembali ke pemilihan karyawan" icon="pi pi-arrow-left" severity="secondary" variant="outlined" fluid @click="navigate('/select-employee')" />
        </section>
    </div>

    <section class="panel mt-4 flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
            <h2 class="panel-title">Keluar dari perangkat ini</h2>
            <p class="mt-1 text-xs text-muted">Token pada perangkat ini akan dicabut.</p>
        </div>
        <Button label="Keluar" icon="pi pi-sign-out" severity="danger" variant="outlined" @click="logout" />
    </section>
</template>
