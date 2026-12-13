import { computed, reactive } from 'vue';

const STORAGE_KEY = 'presensi.language';
const DEFAULT_LOCALE = 'id';

export const supportedLocales = [
    { value: 'id', label: 'Bahasa Indonesia' },
    { value: 'zh-CN', label: '简体中文' },
];

const messages = {
    id: {},
    'zh-CN': {
        'Beranda': '首页',
        'Presensi': '考勤',
        'Slip': '工资单',
        'Cuti': '请假',
        'Profil': '个人资料',
        'Approval': '审批',
        'Navigasi utama': '主导航',
        'Navigasi mobile': '移动导航',
        'Terhubung': '已连接',
        'Presensi langsung tersimpan ke database perusahaan.': '考勤记录会直接保存到公司数据库。',
        'Mode developer · Ganti DB/NIP': '开发者模式 · 切换 DB/NIP',
        'Ganti DB/NIP': '切换 DB/NIP',
        'Offline': '离线',
        'Menyiapkan portal...': '正在准备门户...',
        'Portal karyawan · PWA': '员工门户 · PWA',
        'Selamat datang kembali': '欢迎回来',
        'Masuk untuk mencatat kehadiran dan melihat riwayat kerja Anda.': '登录以记录考勤并查看您的工作记录。',
        'Email': '电子邮件',
        'Kata sandi': '密码',
        'Ingat perangkat ini': '记住此设备',
        'Lupa kata sandi?': '忘记密码？',
        'Masuk ke Presensi': '登录考勤系统',
        'Akun dibuat oleh admin. “Ingat perangkat ini” menyimpan sesi 30 hari pada browser. Jika tidak dipilih, sesi berakhir saat tab ditutup.':
            '账户由管理员创建。“记住此设备”会在浏览器中保存 30 天的会话；未选择时，关闭标签页后会话结束。',
        'Gagal masuk': '登录失败',
        'Pemulihan akun': '账户恢复',
        'Masukkan email akun untuk menerima tautan pengaturan ulang.': '输入账户电子邮件以接收重置链接。',
        'Kirim tautan reset': '发送重置链接',
        'Kembali masuk': '返回登录',
        'Periksa kotak masuk': '请检查收件箱',
        'Jika {email} terdaftar, tautan pengaturan ulang akan dikirim. Tautan berlaku selama 60 menit.':
            '如果 {email} 已注册，系统将发送重置链接。该链接有效期为 60 分钟。',
        'Buka tautan dari perangkat yang sama, lalu buat kata sandi baru di aplikasi Presensi.':
            '请在同一设备上打开链接，然后在考勤应用中创建新密码。',
        'Kembali ke halaman masuk': '返回登录页面',
        'Gunakan email lain': '使用其他电子邮件',
        'Gagal mengirim tautan': '发送链接失败',
        'Keamanan akun': '账户安全',
        'Buat kata sandi baru': '创建新密码',
        'Minimal 8 karakter, terdiri dari huruf dan angka.': '至少 8 个字符，包含字母和数字。',
        'Tautan reset tidak lengkap. Minta tautan baru dari halaman lupa kata sandi.':
            '重置链接不完整。请从忘记密码页面重新申请链接。',
        'Kata sandi baru': '新密码',
        'Ulangi kata sandi': '确认密码',
        'Simpan kata sandi': '保存密码',
        'Kata sandi diperbarui': '密码已更新',
        'Semua sesi lama telah dicabut. Masuk kembali menggunakan kata sandi baru.':
            '所有旧会话已撤销。请使用新密码重新登录。',
        'Masuk sekarang': '立即登录',
        'Ganti password sementara': '更改临时密码',
        'Gunakan password yang Anda terima melalui email reinstate, lalu buat password pribadi sebelum membuka data presensi.':
            '请使用复职邮件中收到的密码，并在访问考勤数据前创建个人密码。',
        'Password sementara': '临时密码',
        'Password baru': '新密码',
        'Ulangi password baru': '确认新密码',
        'Simpan password baru': '保存新密码',
        'Password diperbarui': '密码已更新',
        'Password sementara berhasil diganti.': '临时密码已成功更改。',
        'Portal karyawan': '员工门户',
        'Ringkasan kehadiran dan aktivitas Anda bulan ini.': '您本月的考勤和活动摘要。',
        'Scan QR': '扫描二维码',
        'Buka presensi': '打开考勤',
        'Ajukan cuti': '申请请假',
        'Hadir bulan ini': '本月出勤',
        'hari tercatat': '已记录天数',
        'Terlambat': '迟到',
        'hari': '天',
        'Jam kerja': '工作时间',
        'bulan ini': '本月',
        'Cuti pending': '待处理请假',
        'pengajuan': '申请',
        'Riwayat terbaru': '最近记录',
        'Tujuh catatan terakhir.': '最近七条记录。',
        'Lihat semua': '查看全部',
        'Belum ada riwayat presensi.': '暂无考勤记录。',
        'Data belum dapat dimuat': '数据无法加载',
        'Coba lagi': '重试',
        'jam': '小时',
        'Presensi 5 hari': '5 天考勤',
        'Ringkasan lima hari per halaman. Ketuk card untuk melihat detail jam kerja, istirahat, dan overtime.':
            '每页显示五天摘要。点击卡片查看工作时间、休息和加班详情。',
        'Periode attendance': '考勤周期',
        'Memuat data attendance...': '正在加载考勤数据...',
        'Jam lembur': '加班时数',
        'Jam kerja libur': '休息日工作',
        'Jam lembur libur': '休息日加班',
        'Tambahan shift malam': '夜班津贴',
        'Halaman {page} dari {pages}': '第 {page} 页，共 {pages} 页',
        'Sebelumnya': '上一页',
        'Berikutnya': '下一页',
        'Detail presensi': '考勤详情',
        'Jenis hari': '日期类型',
        'Jam masuk': '上班时间',
        'Keluar istirahat': '休息开始',
        'Masuk istirahat': '休息结束',
        'Jam keluar': '下班时间',
        'Overtime masuk': '加班开始',
        'Overtime keluar': '加班结束',
        'Tutup': '关闭',
        'Pengajuan': '申请',
        'Cuti & izin': '请假与许可',
        'Kirim permintaan dan pantau keputusan admin dari perangkat Anda.': '提交申请并在您的设备上查看审批结果。',
        'Aktifkan notifikasi': '启用通知',
        'Notifikasi aktif': '通知已启用',
        'Notifikasi baru': '新通知',
        'Notifikasi': '通知',
        'Pasang aplikasi': '安装应用',
        'Panduan pemasangan dibuka. Gunakan menu browser untuk memasang aplikasi.': '安装指南已打开。请使用浏览器菜单安装应用。',
        '{count} belum dibaca': '{count} 条未读',
        'Semua notifikasi sudah dibaca': '所有通知均已读',
        'Tandai semua dibaca': '全部标为已读',
        'Belum ada notifikasi': '暂无通知',
        'Izin notifikasi diblokir': '通知权限已被阻止',
        'Aktifkan notifikasi perangkat': '启用设备通知',
        'Buka pengaturan situs pada ikon gembok atau kunci di address bar browser, ubah Notifications menjadi Allow, lalu refresh halaman ini.':
            '点击浏览器地址栏中的锁图标打开网站设置，将“通知”改为“允许”，然后刷新此页面。',
        'Izinkan notifikasi agar approval cuti dan hasil pengajuan tetap diterima ketika PWA ditutup.':
            '允许通知后，即使 PWA 已关闭，也能收到请假审批和申请结果。',
        'Pengajuan belum tersedia': '暂不可提交申请',
        'Pengajuan belum dapat dimuat': '申请无法加载',
        'Belum ada pengajuan': '暂无申请',
        'Pengajuan cuti, sakit, atau izin akan muncul di sini.': '请假、病假或事假申请将显示在这里。',
        'Buat pengajuan pertama': '创建第一份申请',
        'Ajukan cuti atau izin': '申请请假或事假',
        'Jenis': '类型',
        'Tanggal mulai': '开始日期',
        'Tanggal selesai': '结束日期',
        'Alasan': '原因',
        'Catatan tambahan': '附加说明',
        'Opsional': '可选',
        'Gunakan saldo cuti tahunan bila tersedia.': '如有可用额度，请使用年假余额。',
        'Lampiran': '附件',
        'Opsional. JPG, PNG, atau PDF maksimal 5 MB.': '可选。JPG、PNG 或 PDF，最大 5 MB。',
        'Batal': '取消',
        'Kirim pengajuan': '提交申请',
        'Pengajuan berhasil dikirim untuk persetujuan.': '申请已成功提交审批。',
        'Menunggu Supervisor': '等待主管批准',
        'Menunggu Manager': '等待经理批准',
        'Menunggu HR': '等待人力资源确认',
        'Disetujui': '已批准',
        'Ditolak': '已拒绝',
        'Dibatalkan': '已取消',
        'Cuti tahunan': '年假',
        'Sakit': '病假',
        'Izin': '事假',
        'Persetujuan': '审批',
        'Approval cuti': '请假审批',
        'Tinjau pengajuan karyawan yang ditugaskan kepada Anda.': '查看分配给您的员工申请。',
        'Approval belum dapat dimuat': '审批无法加载',
        'Tidak ada pengajuan pending': '暂无待处理申请',
        'Pengajuan baru akan muncul di sini.': '新的申请将显示在这里。',
        'Tolak': '拒绝',
        'Setujui': '批准',
        'Tolak pengajuan': '拒绝申请',
        'Setujui pengajuan': '批准申请',
        'Alasan penolakan': '拒绝原因',
        'Request diteruskan ke HR.': '申请已转交人力资源。',
        'Request diteruskan ke Manager.': '申请已转交经理。',
        'Pengajuan ditolak.': '申请已拒绝。',
        'Payroll': '薪资',
        'Slip gaji': '工资单',
        'Contoh slip gaji periode terakhir. Data di halaman ini masih hardcoded untuk presentasi UI.':
            '最近一期工资单示例。此页面的数据仍为界面演示用固定数据。',
        'Cetak / PDF': '打印 / PDF',
        'Slip gaji karyawan': '员工工资单',
        'Periode {period}': '周期 {period}',
        'Contoh data': '示例数据',
        'Karyawan': '员工',
        'Jabatan / Unit': '职位 / 单位',
        'Rekening': '银行账户',
        'Tanggal bayar': '发薪日期',
        'Take home pay': '实发工资',
        '{days} hari kerja · {hours} jam lembur': '{days} 个工作日 · {hours} 小时加班',
        'Pendapatan': '收入',
        '{count} komponen': '{count} 个项目',
        'Total pendapatan': '总收入',
        'Potongan': '扣款',
        'Total potongan': '总扣款',
        'Hari kerja': '工作日',
        'Lembur': '加班',
        'Shift malam': '夜班',
        'Kerja libur': '休息日工作',
        'Dokumen ini hanya contoh dan bukan bukti pembayaran resmi.': '本文档仅为示例，并非正式付款凭证。',
        'Dibuat otomatis oleh Presensi.': '由 Presensi 自动生成。',
        'Presensi demo': '考勤演示',
        'Aktifkan kamera belakang lalu arahkan ke QR demo. Pada tahap ini hasil scan belum disimpan ke database.':
            '启用后置摄像头并对准演示二维码。当前扫描结果尚未保存到数据库。',
        'Arahkan kamera ke QR Code': '将摄像头对准二维码',
        'Mengaktifkan kamera...': '正在启用摄像头...',
        'QR berhasil dipindai': '二维码扫描成功',
        'QR tidak dikenali': '无法识别二维码',
        'Scan lagi': '再次扫描',
        'Aktifkan kamera untuk memindai': '启用摄像头进行扫描',
        'Browser akan meminta izin kamera. Tidak ada foto yang dikirim atau disimpan.':
            '浏览器将请求摄像头权限。不会发送或保存照片。',
        'Aktifkan kamera': '启用摄像头',
        'Kamera aktif': '摄像头已启用',
        'Matikan senter': '关闭闪光灯',
        'Senter': '闪光灯',
        'Hentikan': '停止',
        'QR test': '测试二维码',
        'Demo': '演示',
        'Buka gambar ini di perangkat lain, lalu pindai dari kamera Presensi.':
            '在另一台设备上打开此图片，然后使用考勤摄像头扫描。',
        'Buka QR test': '打开测试二维码',
        'Uji baca QR demo': '测试读取演示二维码',
        'Kamera tidak dapat digunakan': '摄像头无法使用',
        'Catatan demo': '演示说明',
        'Dioptimalkan untuk Chrome/Edge desktop dan Android.': '针对 Chrome/Edge 桌面端和 Android 优化。',
        'Kamera aktif hanya setelah tombol ditekan.': '仅在按下按钮后启用摄像头。',
        'Kamera otomatis berhenti setelah QR terbaca atau halaman ditutup.': '二维码读取成功或页面关闭后，摄像头会自动停止。',
        'Hasil scan belum mengubah data presensi.': '扫描结果尚不会更改考勤数据。',
        'Akun': '账户',
        'Profil saya': '我的个人资料',
        'Profil karyawan': '员工个人资料',
        'Kelola identitas dan keamanan akun Presensi Anda.': '管理您的考勤账户身份和安全设置。',
        'Profil karyawan terpilih dalam mode developer.': '开发者模式下所选员工的个人资料。',
        'Mode developer': '开发者模式',
        'Masuk sebagai {name} · NIP {nip}': '当前登录为 {name} · NIP {nip}',
        'Nama': '姓名',
        'Simpan profil': '保存个人资料',
        'Profil karyawan bersifat hanya-baca saat menggunakan mode developer.': '使用开发者模式时，员工资料为只读。',
        'Keamanan': '安全',
        'Mengubah kata sandi akan mengakhiri sesi pada perangkat lain.': '更改密码会结束其他设备上的会话。',
        'Kata sandi saat ini': '当前密码',
        'Perbarui kata sandi': '更新密码',
        'Keamanan akun developer': '开发者账户安全',
        'Dalam mode developer, form password karyawan dinonaktifkan agar kredensial karyawan tidak berubah tanpa sengaja.':
            '在开发者模式下，员工密码表单已禁用，以避免意外更改员工凭据。',
        'Kembali ke pemilihan karyawan': '返回员工选择',
        'Keluar dari perangkat ini': '退出此设备',
        'Token pada perangkat ini akan dicabut.': '此设备上的令牌将被撤销。',
        'Keluar': '退出',
        'Bahasa': '语言',
        'Pilih bahasa tampilan aplikasi pada perangkat ini.': '选择此设备上的应用显示语言。',
        'Bahasa Indonesia': '印度尼西亚语',
        '简体中文': '简体中文',
        'Masukkan db_code dan NIP': '输入 db_code 和 NIP',
        'Ganti db_code dan NIP': '切换 db_code 和 NIP',
        'Masukkan konteks baru tanpa logout. Konteks lama tetap aktif sampai data baru berhasil dipilih.':
            '无需退出即可输入新上下文。旧上下文会保持有效，直到新数据验证成功。',
        'Masukkan DB code dan NIP langsung tanpa mencari password karyawan.':
            '直接输入 DB code 和 NIP，无需查找员工密码。',
        'Karyawan yang akan digunakan': '要使用的员工',
        'Pilih DB code lalu isi NIP karyawan secara langsung.': '选择 DB code，然后直接输入员工 NIP。',
        'Pilih db_code': '选择 db_code',
        'NIP': 'NIP',
        'Masukkan NIP': '输入 NIP',
        'Konteks saat ini: {name} · {dbCode} · NIP {nip}. Konteks ini hanya berubah setelah DB code dan NIP baru tervalidasi.':
            '当前上下文：{name} · {dbCode} · NIP {nip}。只有在新 DB code 和 NIP 验证成功后才会更改。',
        'Ganti ke konteks ini': '切换到此上下文',
        'Masuk sebagai karyawan': '以员工身份登录',
        'Kembali ke akun developer': '返回开发者账户',
        'Konteks aktif': '当前上下文',
        'Akun developer': '开发者账户',
        'Konteks karyawan terikat pada sesi perangkat ini. Token attendance diberikan terpisah dan tidak menggantikan token login developer.':
            '员工上下文绑定到此设备会话。考勤令牌单独签发，不会替换开发者登录令牌。',
        'Konteks karyawan aktif': '员工上下文已启用',
        'Masuk sebagai {name}.': '当前登录为 {name}。',
        'Kembali ke akun developer': '返回开发者账户',
        'Pasang Presensi di perangkat ini untuk akses lebih cepat dan notifikasi yang lebih andal.':
            '在此设备上安装 Presensi，以获得更快访问和更可靠的通知。',
        'Pasang': '安装',
        'Cara pasang': '安装方法',
        'Cara memasang PWA': 'PWA 安装方法',
        'Chrome/Edge PC:': 'Chrome/Edge 电脑：',
        'ikon install pada address bar atau menu browser → Install app.':
            '点击地址栏中的安装图标，或打开浏览器菜单 → 安装应用。',
        'Android:': 'Android：',
        'menu ⋮ → Install app / Add to Home screen.': '菜单 ⋮ → 安装应用 / 添加到主屏幕。',
        'iPhone/iPad:': 'iPhone/iPad：',
        'Safari → Share → Add to Home Screen.': 'Safari → 分享 → 添加到主屏幕。',
        'Presensi yang mudah, di mana pun Anda berada.': '无论身在何处，都能轻松完成考勤。',
        'Kehadiran Anda, dalam satu ruang yang tenang.': '在一个简洁的空间中管理您的考勤。',
        'Catat jam kerja, lihat riwayat presensi, dan ajukan cuti langsung dari ponsel atau tablet.':
            '直接在手机或平板上记录工时、查看考勤记录并申请请假。',
        'Clock in/out': '上下班打卡',
        'People · Time · Clarity': '人员 · 时间 · 清晰',
        'Riwayat kerja': '工作记录',
        'Akses internal · Tanpa registrasi publik': '内部访问 · 不开放公开注册',
        'Presensi gagal': '考勤失败',
        '{label} tercatat.': '已记录{label}。',
        'Catat {label}': '记录{label}',
        'Masuk 1': '上班打卡 1',
        'Keluar 1': '下班打卡 1',
        'Masuk 2': '上班打卡 2',
        'Keluar 2': '下班打卡 2',
        'Selamat pagi': '早上好',
        'Selamat siang': '中午好',
        'Selamat sore': '下午好',
        'Selamat malam': '晚上好',
        'Kehadiran': '出勤',
        '{from}–{to} dari {total}': '显示 {from}–{to}，共 {total} 条',
        'Ajukan': '申请',
        '{count} hari': '{count} 天',
        '{count} hari kerja': '{count} 个工作日',
        'Setujui {type} untuk {name}?': '批准 {name} 的{type}申请？',
        'Profil gagal dimuat': '个人资料加载失败',
        'Kata sandi tersimpan': '密码已保存',
        'Izin notifikasi tidak diberikan.': '未授予通知权限。',
        'Notifikasi perangkat diaktifkan.': '设备通知已启用。',
        'Notifikasi gagal diaktifkan': '通知启用失败',
        'Format QR Code tidak tersedia pada perangkat ini.': '此设备不支持二维码格式。',
        'Decoder QR gagal dimuat.': '二维码解码器加载失败。',
        'Decoder QR fallback memerlukan koneksi internet.': '备用二维码解码器需要网络连接。',
        'Kamera memerlukan HTTPS. Akses lewat localhost atau gunakan domain HTTPS.':
            '摄像头需要使用 HTTPS。请通过 localhost 访问或使用 HTTPS 域名。',
        'Kamera tidak tersedia pada browser atau perangkat ini.': '此浏览器或设备没有可用的摄像头。',
        'Izin kamera ditolak. Izinkan akses kamera melalui pengaturan browser lalu coba lagi.':
            '摄像头权限被拒绝。请在浏览器设置中允许摄像头访问后重试。',
        'Kamera tidak ditemukan pada perangkat ini.': '未在此设备上找到摄像头。',
        'Kamera sedang digunakan aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.':
            '摄像头正被其他应用使用。请关闭该应用后重试。',
        'Kamera tidak dapat diaktifkan.': '摄像头无法启用。',
        'QR demo tidak terbaca. Coba gunakan kamera.': '无法读取演示二维码。请尝试使用摄像头。',
        'QR demo tidak dapat dipindai.': '无法扫描演示二维码。',
        'DB code': 'DB code',
        '1–31 Oktober 2026': '2026年10月1日至31日',
        'Slip gaji': '薪资单',
        '5 November 2026': '2026年11月5日',
        'Gaji pokok': '基本工资',
        'Tunjangan jabatan': '职位津贴',
        'Tunjangan kehadiran': '出勤津贴',
        'Upah lembur': '加班费',
        'BPJS Kesehatan': 'BPJS 健康保险',
        'JHT': 'JHT 养老保障',
        'Jaminan pensiun': '养老金',
        'PPh 21': 'PPh 21 所得税',
        'Potongan lain': '其他扣款',
        '{hours}j {minutes}m': '{hours}小时{minutes}分钟',
        '{hours}j': '{hours}小时',
        '{value}j': '{value}小时',
    },
};

function storedLocale() {
    let value = null;

    try {
        value = localStorage.getItem(STORAGE_KEY);
    } catch {
        value = null;
    }

    return supportedLocales.some((item) => item.value === value) ? value : DEFAULT_LOCALE;
}

const state = reactive({
    locale: storedLocale(),
});

export const locale = computed(() => state.locale);
export const dateLocale = computed(() => (state.locale === 'zh-CN' ? 'zh-CN' : 'id-ID'));

export function initializeI18n() {
    document.documentElement.lang = state.locale;
}

export function setLocale(value) {
    state.locale = supportedLocales.some((item) => item.value === value) ? value : DEFAULT_LOCALE;

    try {
        localStorage.setItem(STORAGE_KEY, state.locale);
    } catch {
        // The selected locale still applies until the current tab is closed.
    }

    initializeI18n();
}

export function t(message, replacements = {}) {
    const translated = messages[state.locale]?.[message] || message;

    return Object.entries(replacements).reduce(
        (result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
        translated,
    );
}

export function leaveStatusLabel(status, fallback = '') {
    return t({
        pending_supervisor: 'Menunggu Supervisor',
        pending_manager: 'Menunggu Manager',
        pending_hr: 'Menunggu HR',
        approved: 'Disetujui',
        rejected: 'Ditolak',
        cancelled: 'Dibatalkan',
    }[status] || fallback || status);
}

export function leaveTypeLabel(type, fallback = '') {
    return t({
        leave: 'Cuti',
        sick: 'Sakit',
        permission: 'Izin',
    }[type] || fallback || type);
}

export function attendanceStatusLabel(status, fallback = '') {
    return t({
        present: 'Hadir',
        late: 'Terlambat',
        leave: 'Cuti',
        sick: 'Sakit',
        permission: 'Izin',
        absent: 'Tidak hadir',
        remote: 'Remote',
    }[status] || fallback || status);
}

export function roleLabel(role, fallback = '') {
    return t({
        1: 'Karyawan',
        3: 'Supervisor',
        4: 'Manager',
        8: 'Developer',
    }[Number(role)] || fallback || 'Karyawan');
}
