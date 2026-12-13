<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import { useToast } from 'primevue/usetoast';
import { apiFetch } from '../../api';
import FormField from '../../components/FormField.vue';
import PageHeader from '../../components/PageHeader.vue';
import { useSession } from '../../composables/useSession';
import { t } from '../../i18n';
import { navigate } from '../../router';

const session = useSession();
const toast = useToast();
const dbCodes = ref([]);
const dbCode = ref(null);
const nip = ref('');
const loadingDbCodes = ref(true);
const selecting = ref(false);
const clearing = ref(false);
const error = ref(null);

const selectedEmployee = computed(() => session.state.developerContext?.employee || null);

async function loadDbCodes() {
    loadingDbCodes.value = true;
    error.value = null;
    try {
        const payload = await apiFetch('/v1/developer/companies');
        dbCodes.value = payload.companies || [];

        if (selectedEmployee.value?.db_code) {
            dbCode.value = selectedEmployee.value.db_code;
            nip.value = String(selectedEmployee.value.nip);
        } else if (dbCodes.value.length === 1) {
            dbCode.value = dbCodes.value[0].db_code;
        }
    } catch (requestError) {
        error.value = requestError.message;
    } finally {
        loadingDbCodes.value = false;
    }
}

async function chooseEmployee() {
    const normalizedNip = String(nip.value).trim();
    if (!dbCode.value || normalizedNip === '') return;

    selecting.value = true;
    error.value = null;
    try {
        const employee = await session.selectEmployee(dbCode.value, normalizedNip);
        toast.add({
            severity: 'success',
            summary: t('Konteks karyawan aktif'),
            detail: t('Masuk sebagai {name}.', { name: employee.name }),
            life: 2600,
        });
        navigate('/', { replace: true });
    } catch (requestError) {
        error.value = requestError.errors?.nip?.[0] || requestError.errors?.db_code?.[0] || requestError.message;
    } finally {
        selecting.value = false;
    }
}

async function clearContext() {
    clearing.value = true;
    error.value = null;
    try {
        await session.clearEmployeeContext();
        nip.value = '';
        toast.add({ severity: 'success', summary: t('Kembali ke akun developer'), life: 2400 });
    } catch (requestError) {
        error.value = requestError.message;
    } finally {
        clearing.value = false;
    }
}

async function logout() {
    await session.logout();
    navigate('/login', { replace: true });
}

watch(dbCode, () => {
    nip.value = selectedEmployee.value?.db_code === dbCode.value
        ? String(selectedEmployee.value.nip)
        : '';
});

onMounted(loadDbCodes);
</script>

<template>
    <PageHeader
        :eyebrow="$t('Mode developer')"
        :title="selectedEmployee ? $t('Ganti db_code dan NIP') : $t('Masukkan db_code dan NIP')"
        :description="selectedEmployee
            ? $t('Masukkan konteks baru tanpa logout. Konteks lama tetap aktif sampai data baru berhasil dipilih.')
            : $t('Masukkan DB code dan NIP langsung tanpa mencari password karyawan.')"
    />

    <div class="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <form class="panel p-5 sm:p-6" @submit.prevent="chooseEmployee">
            <div class="flex items-start gap-3">
                <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-gold/20 text-cinnabar"><i class="pi pi-users" /></span>
                <div>
                    <h2 class="panel-title">{{ $t('Karyawan yang akan digunakan') }}</h2>
                    <p class="mt-1 text-xs leading-relaxed text-muted">{{ $t('Pilih DB code lalu isi NIP karyawan secara langsung.') }}</p>
                </div>
            </div>

            <div class="mt-6 grid gap-4">
                <FormField :label="$t('DB code')" for="developer-db-code">
                    <Select
                        v-model="dbCode"
                        input-id="developer-db-code"
                        :options="dbCodes"
                        option-label="db_code"
                        option-value="db_code"
                        :loading="loadingDbCodes"
                        :placeholder="$t('Pilih db_code')"
                        filter
                        fluid
                    />
                </FormField>

                <FormField :label="$t('NIP')" for="developer-nip">
                    <InputText
                        id="developer-nip"
                        v-model="nip"
                        :placeholder="$t('Masukkan NIP')"
                        inputmode="numeric"
                        autocomplete="off"
                        :disabled="!dbCode"
                        fluid
                    />
                </FormField>
            </div>

            <p v-if="selectedEmployee" class="mt-4 rounded-xl bg-stone-50 p-3 text-xs leading-relaxed text-muted">
                {{ $t('Konteks saat ini: {name} · {dbCode} · NIP {nip}. Konteks ini hanya berubah setelah DB code dan NIP baru tervalidasi.', {
                    name: selectedEmployee.name,
                    dbCode: selectedEmployee.db_code,
                    nip: selectedEmployee.nip,
                }) }}
            </p>
            <p v-if="error" class="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{{ error }}</p>

            <div class="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button
                    type="submit"
                    :label="selectedEmployee ? $t('Ganti ke konteks ini') : $t('Masuk sebagai karyawan')"
                    icon="pi pi-arrow-right"
                    icon-pos="right"
                    :loading="selecting"
                    :disabled="!dbCode || !nip || selecting"
                />
                <Button
                    v-if="selectedEmployee"
                    type="button"
                    :label="$t('Kembali ke akun developer')"
                    icon="pi pi-undo"
                    severity="secondary"
                    variant="outlined"
                    :loading="clearing"
                    @click="clearContext"
                />
            </div>
        </form>

        <aside class="space-y-4">
            <section v-if="selectedEmployee" class="panel border-gold/40 bg-amber-50 p-5">
                <p class="text-[0.64rem] font-bold uppercase tracking-[0.18em] text-amber-800">{{ $t('Konteks aktif') }}</p>
                <h2 class="mt-2 text-lg font-extrabold">{{ selectedEmployee.name }}</h2>
                <p class="mt-1 font-mono text-sm font-bold">{{ selectedEmployee.db_code }}</p>
                <p class="mt-1 text-xs text-muted">NIP {{ selectedEmployee.nip }}</p>
                <p v-if="selectedEmployee.company_name" class="mt-2 text-xs text-muted">{{ selectedEmployee.company_name }}</p>
            </section>

            <section class="panel p-5">
                <p class="text-[0.64rem] font-bold uppercase tracking-[0.18em] text-cinnabar">{{ $t('Akun developer') }}</p>
                <h2 class="mt-2 font-bold">{{ session.state.developerContext?.developer.name || session.state.user.name }}</h2>
                <p class="mt-1 text-xs text-muted">{{ session.state.developerContext?.developer.email || session.state.user.email }}</p>
                <p class="mt-3 text-xs leading-relaxed text-muted">
                    {{ $t('Konteks karyawan terikat pada sesi perangkat ini. Token attendance diberikan terpisah dan tidak menggantikan token login developer.') }}
                </p>
                <Button class="mt-5" :label="$t('Keluar')" icon="pi pi-sign-out" severity="danger" variant="outlined" fluid @click="logout" />
            </section>
        </aside>
    </div>
</template>
