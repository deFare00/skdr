// Complete official SKDR-EBS reference options & 76 diseases + SOP metadata
// Synchronized with live skdr.kemkes.go.id/form-ebs-new (all 8 jenis unit, 5 status kejadian,
// 32 sumber informasi/verifikasi, 76 penyakit, 44 hasil lab, 4 tata laksana, 2 sumber W1, 2 status KLB).

export interface EbsSopInfo {
  definisi_operasional: string
  gejala: string
  penularan: string
  pengambilan_spesimen: string
  pengiriman_spesimen: string
  prosedur_lab: string
  pelaporan: string
  respon_cepat?: string
}

export interface EbsPenyakitRef {
  value: string
  label: string
  disease_id: number | null
  disease_name: string | null
  symptoms: string | null
  transmission: string | null
  sop: EbsSopInfo
}

export const EBS_OPSI: Record<string, { value: string; label: string }[]> = {
  jenis_unit: [
    { value: 'BKK', label: 'BKK (Balai Kekarantinaan Kesehatan)' },
    { value: 'Dinas Kesehatan Kabupaten', label: 'Dinas Kesehatan Kabupaten/Kota' },
    { value: 'Dinas Kesehatan Provinsi', label: 'Dinas Kesehatan Provinsi' },
    { value: 'Klinik', label: 'Klinik' },
    { value: 'Laboratorium', label: 'Laboratorium' },
    { value: 'PHEOC', label: 'PHEOC' },
    { value: 'Puskesmas', label: 'Puskesmas' },
    { value: 'Rumah Sakit', label: 'Rumah Sakit' },
  ],
  status_kejadian: [
    { value: 'Dalam investigasi', label: 'Dalam Investigasi' },
    { value: 'Discarded', label: 'Discarded (Bukan Kasus)' },
    { value: 'Terverifikasi', label: 'Terverifikasi' },
    {
      value: 'Terverifikasi dan sudah dilakukan koordinasi lintas sektor',
      label: 'Terverifikasi dan sudah dilakukan koordinasi lintas sektor',
    },
    {
      value: 'Terverifikasi Penyakit Infeksi Emerging',
      label: 'Terverifikasi Penyakit Infeksi Emerging',
    },
  ],
  sumber_informasi: [
    { value: 'Alert SKDR', label: 'Alert SKDR' },
    { value: 'BBLK', label: 'BBLK' },
    { value: 'BBLKL', label: 'BBLKL' },
    { value: 'BBTKL PP', label: 'BBTKL PP' },
    { value: 'BLKM', label: 'BLKM' },
    { value: 'BTKL PP', label: 'BTKL PP' },
    { value: 'EIOS', label: 'EIOS' },
    { value: 'Google Alert', label: 'Google Alert' },
    { value: 'IDAI', label: 'IDAI' },
    { value: 'Kementerian Kesehatan Website', label: 'Kementerian Kesehatan Website' },
    { value: 'Klinik', label: 'Klinik' },
    { value: 'Labkesda Kab/Kota', label: 'Labkesda Kab/Kota' },
    { value: 'Labkesda Provinsi', label: 'Labkesda Provinsi' },
    { value: 'Litbangkes', label: 'Litbangkes' },
    { value: 'Media Massa', label: 'Media Massa' },
    { value: 'Petugas KKP', label: 'Petugas KKP' },
    { value: 'Petugas Puskesmas', label: 'Petugas Puskesmas' },
    { value: 'Petugas PUSTU', label: 'Petugas PUSTU' },
    { value: 'Petugas RS', label: 'Petugas RS' },
    { value: 'Petugas Surv Kab', label: 'Petugas Surveilans Kab/Kota' },
    { value: 'Petugas Surv Prov', label: 'Petugas Surveilans Provinsi' },
    { value: 'Petugas Surv Prov dan Kab', label: 'Petugas Surveilans Provinsi & Kab/Kota' },
    { value: 'Praktek Dokter Swasta', label: 'Praktek Dokter Swasta' },
    { value: 'SIZE', label: 'SIZE' },
    { value: 'Subdit PIE', label: 'Subdit PIE' },
    { value: 'Subdit Surveilans', label: 'Subdit Surveilans' },
    { value: 'Surveilans Berbasis Masyarakat (SBM)', label: 'Surveilans Berbasis Masyarakat (SBM)' },
    { value: 'Surveilans Serotyping Dengue', label: 'Surveilans Serotyping Dengue' },
    { value: 'Tim AFP Data', label: 'Tim AFP Data' },
    { value: 'Tim Komli', label: 'Tim Komli' },
    { value: 'WHO Indonesia', label: 'WHO Indonesia' },
    { value: 'lainnya', label: 'Lainnya' },
  ],
  hasil_lab: [
    { value: 'Cryptococcus neoformans', label: 'Cryptococcus neoformans' },
    { value: 'Cryptosporidium', label: 'Cryptosporidium' },
    { value: 'DBD', label: 'DBD' },
    { value: 'Demam Dengue', label: 'Demam Dengue' },
    { value: 'Demam Kuning', label: 'Demam Kuning' },
    { value: 'disentriae', label: 'Disentriae' },
    { value: 'E. coli', label: 'E. coli' },
    { value: 'Entero Toxin Escherichia coli (ETEC)', label: 'Entero Toxin Escherichia coli (ETEC)' },
    {
      value: 'Enteropathogenic Escherechia coli (EPEC)',
      label: 'Enteropathogenic Escherichia coli (EPEC)',
    },
    { value: 'GHPR', label: 'GHPR' },
    { value: 'Giardia lamblia', label: 'Giardia lamblia' },
    { value: 'Hemophilus influenzae', label: 'Haemophilus influenzae' },
    { value: 'Hepatitis A', label: 'Hepatitis A' },
    {
      value: 'Hepatitis Akut yang tidak diketahui etiologinya',
      label: 'Hepatitis Akut yang tidak diketahui etiologinya',
    },
    { value: 'Hepatitis B', label: 'Hepatitis B' },
    { value: 'Hepatitis C', label: 'Hepatitis C' },
    { value: 'Hepatitis E', label: 'Hepatitis E' },
    { value: 'Japanese encephalitis', label: 'Japanese encephalitis' },
    { value: 'Kelompok streptococci', label: 'Kelompok streptococci' },
    {
      value: 'Keracunan karena paparan zat berbahaya',
      label: 'Keracunan karena paparan zat berbahaya',
    },
    {
      value: 'Keracunan oleh obat-obatan dan bahan biologi',
      label: 'Keracunan oleh obat-obatan dan bahan biologi',
    },
    { value: 'Keracunan pangan', label: 'Keracunan pangan' },
    { value: 'Lyssa', label: 'Lyssa' },
    { value: 'Mix', label: 'Mix' },
    { value: 'Monkeypox', label: 'Monkeypox (Mpox)' },
    { value: 'Negatif', label: 'Negatif' },
    { value: 'Neisseria meningitidis', label: 'Neisseria meningitidis' },
    { value: 'P. falciparum', label: 'P. falciparum' },
    { value: 'P. knowlesi', label: 'P. knowlesi' },
    { value: 'P. malariae', label: 'P. malariae' },
    { value: 'P. ovale', label: 'P. ovale' },
    { value: 'P. vivax', label: 'P. vivax' },
    { value: 'Pending', label: 'Pending' },
    { value: 'Pertusis', label: 'Pertusis' },
    { value: 'Pneumonia Hasil Foto Thorax', label: 'Pneumonia Hasil Foto Thorax' },
    { value: 'Positif', label: 'Positif' },
    { value: 'Positif Antrax', label: 'Positif Antraks' },
    { value: 'Rotavirus', label: 'Rotavirus' },
    { value: 'Salmonella typhi', label: 'Salmonella typhi' },
    { value: 'Shigella', label: 'Shigella' },
    { value: 'Staphylococcus sp.', label: 'Staphylococcus sp.' },
    { value: 'Streptococcus pneumoniae', label: 'Streptococcus pneumoniae' },
    { value: 'Tidak memerlukan pemeriksaan lab', label: 'Tidak memerlukan pemeriksaan lab' },
    { value: 'Vibrio cholera', label: 'Vibrio cholera' },
  ],
  tatalaksana: [
    { value: 'Isolasi', label: 'Isolasi' },
    { value: 'Karantina', label: 'Karantina' },
    { value: 'Pengobatan', label: 'Pengobatan' },
    { value: 'Rujukan', label: 'Rujukan' },
  ],
  sumber_w1: [
    { value: 'Dinkes Kako', label: 'Dinkes Kab/Kota' },
    { value: 'Puskesmas', label: 'Puskesmas' },
  ],
  status_klb: [
    { value: 'Berakhir', label: 'Berakhir' },
    { value: 'Masih Berlangsung', label: 'Masih Berlangsung' },
  ],
  ya_tidak: [
    { value: 'Ya', label: 'Ya' },
    { value: 'Tidak', label: 'Tidak' },
  ],
  kelompok_unit: [
    { value: 'Pemerintah', label: 'Pemerintah' },
    { value: 'TNI', label: 'TNI' },
    { value: 'Polri', label: 'Polri' },
    { value: 'Swasta', label: 'Swasta' },
  ],
  kelamin: [
    { value: 'Pria', label: 'Laki-laki (Pria)' },
    { value: 'Wanita', label: 'Perempuan (Wanita)' },
  ],
  pekerjaan: [
    { value: 'Dokter hewan', label: 'Dokter Hewan' },
    { value: 'Karyawan', label: 'Karyawan' },
    { value: 'Mahasiswa', label: 'Mahasiswa' },
    { value: 'Pekerja pabrik makanan ternak', label: 'Pekerja Pabrik Makanan Ternak' },
    { value: 'Pekerja pabrik pupuk', label: 'Pekerja Pabrik Pupuk' },
    { value: 'Pekerja Pabrik Tekstil', label: 'Pekerja Pabrik Tekstil' },
    { value: 'Pekerja Peternakan', label: 'Pekerja Peternakan' },
    { value: 'Pekerja tempat pemotongan hewan', label: 'Pekerja Tempat Pemotongan Hewan' },
    { value: 'Pelajar', label: 'Pelajar' },
    { value: 'Petani', label: 'Petani' },
    { value: 'Swasta', label: 'Swasta' },
    { value: 'Tidak bekerja', label: 'Tidak Bekerja' },
    { value: 'Wiraswasta', label: 'Wiraswasta' },
    { value: 'Lain-lain', label: 'Lain-lain' },
  ],
  status_imunisasi: [
    { value: '1x', label: '1x' },
    { value: '2x', label: '2x' },
    { value: '3x', label: '3x' },
    { value: '4x', label: '4x' },
    { value: 'Lengkap', label: 'Lengkap' },
    { value: 'Tidak lengkap', label: 'Tidak Lengkap' },
    { value: 'Tidak pernah', label: 'Tidak Pernah' },
    { value: 'Tidak diketahui', label: 'Tidak Diketahui' },
  ],
  status_akhir: [
    { value: 'Masih dalam perawatan', label: 'Masih Dalam Perawatan' },
    { value: 'Sakit', label: 'Sakit' },
    { value: 'Sehat', label: 'Sehat' },
    { value: 'Meninggal', label: 'Meninggal' },
  ],
  kanal_simpan: [
    { value: 'Web', label: 'Web' },
    { value: 'WA', label: 'WA (WhatsApp)' },
    { value: 'E-PUSK', label: 'E-PUSK' },
  ],
}

const RAW_76_PENYAKIT: string[] = [
  'Acute Flaccid Paralysis (AFP)',
  'Campak',
  'Chikungunya',
  'Conjunctivitis',
  'COVID-19',
  'Demam Kuning (Yellow Fever)',
  'Demam Lassa',
  'Dengue',
  'Diare Akut',
  'Diare Berdarah/ Disentri',
  'Difteri',
  'Difteri Konfirm Laboratorium',
  'Difteri Observasi',
  'Difteri Probable',
  'Gangguan Ginjal Akut Misterius',
  'Gigitan Hewan Penular Rabies (GHPR)',
  'Gigitan Ular',
  'Hantavirus',
  'Hepatitis A',
  'Hepatitis E',
  'Hewan Ternak Sakit/Mati Mendadak',
  'HFMD',
  'ILI (Penyakit Serupa Influenza)',
  'Influenza A',
  'Influenza B',
  'ISPA/Pneumoni (dengan hasil lab)',
  'Japanese encephalitis',
  'Keracunan Pangan',
  'Kluster penyakit yang tidak lazim',
  'Kolera',
  'Konfirmasi Anthraks',
  'Konfirmasi Avian Influenza',
  'Legionellosis',
  'Leptospirosis',
  'Malaria',
  'Meningitis Streptococcus Suis',
  'Meningitis/Encephalitis',
  'MERS-CoV',
  'Mpox',
  'Penyakit lain-lain',
  'Penyakit Virus Ebola (PVE/EVD)',
  'Pertusis',
  'PES (Sampar)',
  'Pnemonia',
  'Polio',
  'Pontensial Zoonosis - Penyakit Infeksius Baru',
  'Probable Anthraks',
  'Probable Avian Influenza',
  'Probable Leptospirosis',
  'Rabies Klinis',
  'Rabies Konfirmasi',
  'Rubella',
  'Suspek Anthraks',
  'Suspek Avian Influenza',
  'Suspek Campak',
  'Suspek Difteri',
  'Suspek Hanta',
  'Suspek Japanese encephalitis',
  'Suspek Kolera',
  'Suspek Legionellosis',
  'Suspek Leptospirosis',
  'Suspek Meninghitis',
  'Suspek MERS-CoV',
  'Suspek MPox',
  'Suspek Mumps',
  'Suspek Penyakit Virus Nipah',
  'Suspek Pertusis',
  'Suspek Varicella',
  'Suspek Zika',
  'Syndrome Jaundice Acute',
  'Tetanus',
  'Tetanus Neonatorum',
  'Tifoid',
  'Unggas Sakit/Mati Mendadak',
  'Virus Marburg',
  'Zika',
]

const SPECIFIC_SOPS: Record<string, Partial<EbsSopInfo>> = {
  'Suspek Campak': {
    definisi_operasional: 'Setiap kasus dengan gejala demam (≥38°C) dan ruam makulopapular disertai salah satu dari batuk (cough), pilek (coryza), atau mata merah (conjunctivitis).',
    gejala: 'Demam tinggi ≥38°C, ruam makulopapular mulai dari belakang telinga/wajah menyebar ke seluruh tubuh, batuk, pilek, konjungtivitis.',
    penularan: 'Droplet dan udara (airborne) dari sekret saluran pernapasan penderita.',
    pengambilan_spesimen: 'Ambil serum darah (3–5 mL) pada hari ke-4 s/d ke-28 sejak timbul ruam, serta usap tenggorok/urin bila dalam 5 hari onset ruam.',
    pengiriman_spesimen: 'Simpan pada suhu 2–8°C dalam vaccine carrier dengan ice pack, kirim ke laboratorium rujukan campak-rubella maksimal 3 hari.',
    prosedur_lab: 'Pemeriksaan serologi IgM Campak/Rubella (ELISA) dan RT-PCR untuk genotipe virus bila diperlukan.',
    pelaporan: 'Lapor dalam <24 jam ke Dinkes Kab/Kota melalui SKDR EBS & formulir MR-01; lakukan PE dan investigasi cakupan imunisasi.',
    respon_cepat: 'Isolasi kasus, pemberian Vitamin A, pelacakan kontak erat, serta kajian Outbreak Response Immunization (ORI).',
  },
  Campak: {
    definisi_operasional: 'Kasus suspek campak yang telah terkonfirmasi laboratorium (IgM positif / PCR positif) atau memiliki hubungan epidemiologi dengan kasus konfirmasi.',
    gejala: 'Demam ≥38°C, ruam makulopapular, batuk, pilek, konjungtivitis, bintik Koplik.',
    penularan: 'Droplet dan airborne; sangat menular 4 hari sebelum hingga 4 hari sesudah timbul ruam.',
    pengambilan_spesimen: 'Spesimen serum darah untuk IgM dan usap nasofaring/urin untuk isolasi/PCR virus.',
    pengiriman_spesimen: 'Cold chain 2–8°C menggunakan triple packaging ke lab rujukan nasional/regional.',
    prosedur_lab: 'ELISA IgM Campak dan RT-PCR konfirmasi.',
    pelaporan: 'Wajib lapor <24 jam via EBS dan W1 bila memenuhi kriteria KLB (≥2 kasus konfirmasi berhubungan epidemiologi).',
  },
  'Gigitan Hewan Penular Rabies (GHPR)': {
    definisi_operasional: 'Setiap kasus gigitan, cakaran, atau jilatan pada kulit luka/mukosa oleh Hewan Penular Rabies (anjing, kucing, kera, kelelawar).',
    gejala: 'Luka gigitan/cakaran risiko rendah hingga tinggi; pada rabies klinis muncul hidrofobia, aerofobia, agitasi, parestesia di lokasi gigitan.',
    penularan: 'Air liur hewan terinfeksi virus Lyssa melalui gigitan, cakaran, atau kontak mukosa.',
    pengambilan_spesimen: 'Untuk hewan yang mati/dieliminasi: spesimen otak hewan oleh dinas peternakan/keswan (koordinasi SIZE). Pada manusia suspek rabies: saliva, biopsi kulit tengkuk, CSF.',
    pengiriman_spesimen: 'Spesimen manusia dikemas triple packaging suhu 2–8°C (atau beku -20°C bila >24 jam); hewan dikirim ke BBVet/Lab Keswan.',
    prosedur_lab: 'FAT (Fluorescent Antibody Test) pada otak hewan; RT-PCR Lyssavirus pada saliva/CSF manusia.',
    pelaporan: 'Lapor segera <24 jam via SKDR EBS dan koordinasi lintas sektor One Health (SIZE) dengan Dinas Pertanian/Peternakan.',
    respon_cepat: 'Cuci luka dengan sabun di air mengalir 15 menit, berikan antiseptik, VAR (Vaksin Anti Rabies) dan SAR sesuai indikasi luka risiko tinggi, observasi HPR 14 hari.',
  },
  Dengue: {
    definisi_operasional: 'Demam mendadak 2–7 hari tanpa sebab jelas disertai ≥2 tanda: nyeri kepala, nyeri retro-orbital, mialgia, artralgia, ruam, manifestasi perdarahan, atau trombositopenia/hemokonsentrasi.',
    gejala: 'Demam tinggi mendadak, nyeri belakang mata, nyeri otot/sendi, petekie, mual/muntah, tanda bahaya kebocoran plasma.',
    penularan: 'Gigitan nyamuk Aedes aegypti dan Aedes albopictus yang terinfeksi virus Dengue (DENV 1–4).',
    pengambilan_spesimen: 'Darah vena (serum) hari ke-1–5 untuk NS1/RT-PCR, atau hari ke-5 ke atas untuk IgM/IgG Dengue.',
    pengiriman_spesimen: 'Serum dipisahkan, disimpan 2–8°C dalam coolbox menuju Labkesda/BBTKLPP.',
    prosedur_lab: 'RDT NS1, ELISA IgM/IgG, dan RT-PCR serotyping DENV 1–4.',
    pelaporan: 'Lapor via SKDR EBS/IBS, lakukan PE radius 100 m dari rumah kasus, pemeriksaan jentik (ABJ), dan PSN 3M Plus.',
  },
  'Diare Akut': {
    definisi_operasional: 'Buang air besar lembek atau cair ≥3 kali dalam 24 jam yang berlangsung kurang dari 14 hari.',
    gejala: 'BAB cair frekuensi meningkat, mual, muntah, nyeri perut, demam, tanda dehidrasi (haus, mata cekung, turgor menurun).',
    penularan: 'Fekal-oral melalui air minum atau makanan yang terkontaminasi bakteri, virus (Rotavirus), atau parasit.',
    pengambilan_spesimen: 'Usap dubur (rectal swab) dalam media transport Cary-Blair atau tinja segar dalam pot steril sebelum pemberian antibiotik.',
    pengiriman_spesimen: 'Media Cary-Blair suhu ruang/2–8°C segera dikirim <24 jam ke laboratorium rujukan.',
    prosedur_lab: 'Kultur bakteri patogen (Vibrio cholerae, Salmonella, Shigella, E. coli), pemeriksaan mikroskopis, atau antigen Rotavirus.',
    pelaporan: 'Lapor segera bila terjadi peningkatan ≥2× lipat kasus atau klaster (dugaan KLB Diare/Kolera) melalui EBS & W1.',
  },
  'Keracunan Pangan': {
    definisi_operasional: 'Kejadian dimana terdapat 2 orang atau lebih menderita sakit dengan gejala sama/hampir sama setelah mengonsumsi pangan yang sama dan diduga kuat sebagai sumber penularan.',
    gejala: 'Mual, muntah, nyeri/kram perut, diare, pusing, demam, atau gejala neurologis sesuai agen biologis/kimia.',
    penularan: 'Konsumsi pangan/minuman yang terkontaminasi agen biologis (bakteri/toksin), kimia, atau fisik.',
    pengambilan_spesimen: 'Ambil sampel sisa makanan/minuman tersangka (≥200 g), muntahan, usap dubur penderita, serta usap alat masak/penjamah makanan.',
    pengiriman_spesimen: 'Sampel pangan & klinis disimpan suhu 2–8°C (jangan dibekukan untuk mikrobiologi), diberi label lengkap, dikirim ke Labkesda/BPOM/BBTKLPP.',
    prosedur_lab: 'Uji mikrobiologi pangan (Salmonella, S. aureus, B. cereus, E. coli) dan uji kimia/toksikologi sesuai kecurigaan klinis.',
    pelaporan: 'Wajib lapor <24 jam sebagai KLB Keracunan Pangan ke Dinkes, PHEOC, dan koordinasi BPOM/Lintas Sektor.',
  },
  'Suspek Difteri': {
    definisi_operasional: 'Gejala faringitis, tonsilitis, atau laringitis disertai pseudomembran putih keabu-abuan yang sulit lepas dan mudah berdarah bila disentuh.',
    gejala: 'Nyeri tenggorok, demam ringan, pseudomembran abu-abu di tonsil/faring, pembengkakan leher (bullneck), sesak napas/stridor.',
    penularan: 'Droplet saluran napas dan kontak langsung dengan sekret penderita.',
    pengambilan_spesimen: 'Usap tenggorok (throat swab) di bawah/tepi pseudomembran dan usap hidung dimasukkan ke media Amies sebelum pemberian antibiotik.',
    pengiriman_spesimen: 'Kirim dalam media Amies suhu 2–8°C ke laboratorium rujukan difteri (BBLK/BKPK) secepatnya.',
    prosedur_lab: 'Kultur Corynebacterium diphtheriae, uji Elek (toksigenisitas), dan PCR gen tox.',
    pelaporan: '1 kasus suspek = potensi KLB! Lapor <24 jam via EBS & W1, isolasi kasus, berikan ADS + antibiotik, profilaksis kontak erat, dan ORI.',
  },
  'Suspek Leptospirosis': {
    definisi_operasional: 'Demam akut (≥38,5°C) dan/atau nyeri kepala hebat disertai mialgia (terutama betis), malaise, suffusi konjungtiva, serta riwayat kontak lingkungan terkontaminasi urin tikus/banjir dalam 2 minggu terakhir.',
    gejala: 'Demam mendadak, nyeri otot betis, mata merah (conjunctival suffusion), ikterus, oliguria, perdarahan.',
    penularan: 'Kontak kulit luka atau mukosa dengan air, tanah, atau lumpur yang terkontaminasi urin hewan (terutama tikus) pembawa Leptospira.',
    pengambilan_spesimen: 'Darah utuh/serum pada fase akut (hari 1–7) untuk RDT IgM/PCR dan serum konvalesen (14 hari kemudian) untuk MAT.',
    pengiriman_spesimen: 'Kirim serum dalam suhu 2–8°C dengan triple packaging ke BBTKLPP / laboratorium rujukan leptospirosis.',
    prosedur_lab: 'RDT Leptospira IgM, ELISA IgM, RT-PCR, dan MAT (Microscopic Agglutination Test) sebagai baku emas.',
    pelaporan: 'Lapor via EBS & Form PE Leptospirosis, lakukan pengendalian vektor tikus dan edukasi APD di daerah rawan banjir.',
  },
  'Suspek Anthraks': {
    definisi_operasional: 'Kasus dengan lesi kulit khas (eschar hitam tidak nyeri dengan edema), gejala gastrointestinal, atau inhalasi disertai riwayat kontak hewan sakit/mati mendadak atau konsumsi daging hewan suspek antraks.',
    gejala: 'Antraks kulit: papul → vesikel → eschar hitam; Antraks GI: mual, muntah darah, nyeri perut hebat; Antraks inhalasi: demam, sesak berat.',
    penularan: 'Kontak langsung kulit luka dengan hewan/produk hewan terinfeksi, konsumsi daging tidak matang, atau inhalasi spora Bacillus anthracis.',
    pengambilan_spesimen: 'Usap cairan vesikel/lesi kulit, darah untuk kultur/PCR sebelum antibiotik. Gunakan APD lengkap dan hindari nekropsi hewan di lapangan.',
    pengiriman_spesimen: 'Triple packaging kategori A/B sesuai biosafety, rujuk ke BBLK/BKPK dan koordinasi SIZE dengan Dinas Peternakan.',
    prosedur_lab: 'Pewarnaan Gram/Methylene Blue, kultur Bacillus anthracis, dan konfirmasi PCR.',
    pelaporan: 'Lapor segera <24 jam ke PHEOC/Dinkes via EBS & koordinasi lintas sektor One Health (SIZE).',
  },
  'Acute Flaccid Paralysis (AFP)': {
    definisi_operasional: 'Semua anak berusia <15 tahun dengan kelumpuhan mendadak yang bersifat layuh (flaccid), bukan disebabkan oleh ruda paksa/trauma.',
    gejala: 'Kelemahan atau kelumpuhan akut dan layuh pada satu atau lebih ekstremitas, refleks tendon menurun/hilang.',
    penularan: 'Fekal-oral (virus Polio) melalui air/makanan terkontaminasi feses penderita.',
    pengambilan_spesimen: 'Ambil 2 sampel tinja adekuat (masing-masing ≥8 gram) dengan jarak minimal 24 jam dalam 14 hari sejak onset kelumpuhan.',
    pengiriman_spesimen: 'Simpan dan kirim pada suhu 2–8°C (reverse cold chain) ke Laboratorium Polio Nasional dalam 72 jam.',
    prosedur_lab: 'Isolasi virus Polio & Intratypic Differentiation (ITD) di Lab Rujukan Polio.',
    pelaporan: 'Lapor <24 jam via SKDR EBS & formulir FP1; lakukan pencarian kasus aktif dan kunjungan ulang hari ke-60.',
  },
  'ILI (Penyakit Serupa Influenza)': {
    definisi_operasional: 'Infeksi saluran pernapasan akut dengan demam terukur ≥38°C dan batuk dengan onset dalam 10 hari terakhir.',
    gejala: 'Demam ≥38°C, batuk, nyeri tenggorok, pilek, nyeri otot, sakit kepala, lemah.',
    penularan: 'Droplet pernapasan dan kontak permukaan terkontaminasi virus Influenza A/B atau patogen respirasi lain.',
    pengambilan_spesimen: 'Usap nasofaring dan orofaring dimasukkan ke dalam media VTM (Viral Transport Medium).',
    pengiriman_spesimen: 'Simpan dan kirim pada suhu 2–8°C ke Labkesda/BBLK rujukan sentinel ILI/SARI maksimal 48 jam.',
    prosedur_lab: 'RT-PCR Influenza A/B, subtyping H1N1/H3N2/H5N1 bila terindikasi, dan SARS-CoV-2.',
    pelaporan: 'Lapor segera via EBS bila ditemukan klaster ILI atau riwayat kontak unggas sakit/mati mendadak.',
  },
  'Suspek Avian Influenza': {
    definisi_operasional: 'Demam ≥38°C disertai gejala ISPA/pneumonia dan riwayat kontak dengan unggas sakit/mati mendadak atau lingkungan tercemar dalam 7–14 hari terakhir.',
    gejala: 'Demam tinggi, batuk, sesak napas progresif cepat, mialgia, kadang disertai diare atau konjungtivitis.',
    penularan: 'Kontak erat dengan unggas terinfeksi, ekskreta unggas, atau pasar unggas hidup yang terkontaminasi virus H5N1/H5N6/H9N2.',
    pengambilan_spesimen: 'Usap nasofaring dan tenggorok dalam VTM dengan APD level tinggi (N95, pelindung mata, gaun, sarung tangan).',
    pengiriman_spesimen: 'Triple packaging suhu 2–8°C menuju Lab Rujukan Nasional PIE (Prof. Sri Oemijati / BBLK).',
    prosedur_lab: 'RT-PCR Influenza A subtipe H5/H7/H9.',
    pelaporan: 'Lapor segera <24 jam ke PHEOC Kemenkes & koordinasi SIZE dengan Dinas Peternakan setempat.',
  },
  'COVID-19': {
    definisi_operasional: 'Infeksi saluran napas akut akibat SARS-CoV-2 dengan gejala demam/batuk/anosmia atau konfirmasi RDT-Ag/RT-PCR.',
    gejala: 'Demam, batuk, kelelahan, sakit tenggorokan, anosmia/ageusia, sesak napas pada kasus sedang-berat.',
    penularan: 'Droplet dan aerosol saluran pernapasan terutama pada ruangan tertutup berventilasi buruk.',
    pengambilan_spesimen: 'Usap nasofaring/orofaring dalam VTM untuk RT-PCR atau swab hidung untuk RDT Antigen.',
    pengiriman_spesimen: 'Cold chain 2–8°C dalam triple packaging bila dikirim ke laboratorium rujukan untuk WGS.',
    prosedur_lab: 'RT-PCR SARS-CoV-2 dan Whole Genome Sequencing (WGS) untuk surveilans varian.',
    pelaporan: 'Catat di SKDR EBS bila ditemukan klaster/peningkatan signifikan atau kasus berat/meninggal.',
  },
  'Suspek MPox': {
    definisi_operasional: 'Ruam akut tidak jelas sebabnya (makula → papul → vesikel → pustul → krusta) disertai ≥1 gejala: demam >38,5°C, limfadenopati, sakit kepala, nyeri punggung, atau astenia.',
    gejala: 'Demam, pembesaran kelenjar getah bening (limfadenopati), ruam vesikopustular berumbilikasi sentrifugal atau area anogenital.',
    penularan: 'Kontak fisik erat kulit-ke-kulit dengan lesi, cairan tubuh, droplet pernapasan dekat, atau benda terkontaminasi.',
    pengambilan_spesimen: 'Usap cairan/atap lesi vesikel atau krusta dimasukkan ke tabung kering/VTM dengan APD lengkap.',
    pengiriman_spesimen: 'Triple packaging suhu 2–8°C ke Lab Rujukan Nasional PIE (BKPK/BBLK).',
    prosedur_lab: 'RT-PCR Monkeypox Virus (MPXV) Clade I / Clade II.',
    pelaporan: 'Lapor segera <24 jam ke PHEOC/Dinkes, isolasi kasus sampai seluruh krusta lepas, dan pelacakan kontak erat 21 hari.',
  },
  Mpox: {
    definisi_operasional: 'Kasus suspek Mpox dengan hasil pemeriksaan RT-PCR positif Monkeypox Virus.',
    gejala: 'Ruam vesikopustular progresif, limfadenopati, demam, nyeri otot.',
    penularan: 'Kontak langsung lesi/cairan tubuh dan kontak erat berkepanjangan.',
    pengambilan_spesimen: 'Usap lesi/krusta dalam VTM/tabung steril untuk konfirmasi & sekuensing clade.',
    pengiriman_spesimen: 'Triple packaging 2–8°C ke laboratorium rujukan nasional.',
    prosedur_lab: 'RT-PCR MPXV dan WGS.',
    pelaporan: 'Wajib lapor <24 jam via SKDR EBS & sistem pelaporan PIE Kemenkes.',
  },
}

function buildDefaultSop(name: string): EbsSopInfo {
  const lower = name.toLowerCase()
  const isZoonosis =
    lower.includes('hewan') ||
    lower.includes('unggas') ||
    lower.includes('rabies') ||
    lower.includes('anthraks') ||
    lower.includes('avian') ||
    lower.includes('lepto') ||
    lower.includes('zoonosis') ||
    lower.includes('hanta') ||
    lower.includes('nipah')
  const isResp =
    lower.includes('influenza') ||
    lower.includes('ispa') ||
    lower.includes('pnemonia') ||
    lower.includes('mers') ||
    lower.includes('pertusis') ||
    lower.includes('difteri') ||
    lower.includes('legionel')
  const isEnteric =
    lower.includes('diare') ||
    lower.includes('kolera') ||
    lower.includes('tifoid') ||
    lower.includes('hepatitis') ||
    lower.includes('keracunan')

  return {
    definisi_operasional: `Kejadian, rumor, atau klaster kasus dengan kecurigaan klinis/epidemiologis terhadap ${name} yang berpotensi menimbulkan KLB/wabah dan memerlukan verifikasi cepat dalam <24 jam.`,
    gejala: isResp
      ? 'Demam, batuk, nyeri tenggorok, sesak napas, atau tanda infeksi saluran pernapasan akut yang memberat.'
      : isEnteric
        ? 'Gangguan saluran cerna akut (diare, mual, muntah, nyeri perut, ikterus) dengan atau tanpa demam dan dehidrasi.'
        : 'Gejala klinis akut sesuai sindrom penyakit potensial KLB (demam, ruam, perdarahan, kelumpuhan, atau penurunan kesadaran).',
    penularan: isZoonosis
      ? 'Zoonosis (kontak dengan hewan sakit/mati, gigitan, vektor, atau produk hewan terkontaminasi); perlu koordinasi lintas sektor One Health (SIZE).'
      : isResp
        ? 'Droplet/aerosol saluran pernapasan dan kontak erat dengan penderita.'
        : isEnteric
          ? 'Fekal-oral melalui makanan/minuman atau lingkungan sanitasi yang terkontaminasi.'
          : 'Penularan antarmanusia, vektor, atau paparan lingkungan sesuai etiologi penyakit.',
    pengambilan_spesimen: isResp
      ? 'Pengambilan usap nasofaring/orofaring dalam media VTM/Amies dengan APD standar kewaspadaan droplet/airborne.'
      : isEnteric
        ? 'Pengambilan tinja segar/usap dubur (Cary-Blair) dan/atau sampel air/pangan tersangka sebelum terapi antibiotik.'
        : 'Pengambilan spesimen klinis sesuai sindrom (darah/serum, usap lesi, atau cairan tubuh) dalam wadah steril berlabel lengkap.',
    pengiriman_spesimen: 'Kemas menggunakan sistem triple packaging, jaga rantai dingin 2–8°C, sertakan formulir permintaan lab & kronologi singkat ke Labkesda/BBTKLPP/BBLK.',
    prosedur_lab: 'Pemeriksaan konfirmasi laboratorium (RDT/ELISA/kultur/RT-PCR) di laboratorium rujukan sesuai pedoman surveilans Kemenkes RI.',
    pelaporan: `Laporkan segera dalam <24 jam melalui SKDR EBS, lakukan verifikasi rumor, Penyelidikan Epidemiologi (PE), serta aktivasi TGC dan Formulir W1 bila memenuhi kriteria KLB.`,
    respon_cepat: isZoonosis
      ? 'Tata laksana klinis segera, isolasi/pencegahan penularan, dan koordinasi cepat dengan Dinas Peternakan/Kesehatan Hewan (SIZE).'
      : 'Tata laksana kasus, pengendalian faktor risiko lingkungan, komunikasi risiko masyarakat, dan koordinasi lintas sektor.',
  }
}

export const EBS_PENYAKIT_LIST: EbsPenyakitRef[] = RAW_76_PENYAKIT.map((name, idx) => {
  const base = buildDefaultSop(name)
  const override = SPECIFIC_SOPS[name] || {}
  const sop: EbsSopInfo = { ...base, ...override }
  return {
    value: name,
    label: name,
    disease_id: idx + 1,
    disease_name: name,
    symptoms: sop.gejala,
    transmission: sop.penularan,
    sop,
  }
})

export const EBS_LAMPIRAN_LIMITS = {
  max_bytes: 5 * 1024 * 1024,
  tipe: [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'text/csv',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ],
}

export function findEbsSop(penyakitValue: string | null | undefined): EbsPenyakitRef | null {
  if (!penyakitValue) return null
  const needle = penyakitValue.trim().toLowerCase()
  return (
    EBS_PENYAKIT_LIST.find(
      (p) => p.value.toLowerCase() === needle || p.label.toLowerCase() === needle,
    ) || null
  )
}
