'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bell,
  Building2,
  Check,
  Loader2,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import {
  TtdkAlert,
  TtdkBadge,
  TtdkButton,
  TtdkCard,
  TtdkInput,
  TtdkRadio,
  TtdkSelectbox,
  TtdkTable,
  TtdkTableBody,
  TtdkTableCell,
  TtdkTableHead,
  TtdkTableHeader,
  TtdkTableRow,
  TtdkText,
  ttdkToast,
} from '@/components/ui/Satusehat'
import { peFetch } from '@/lib/pe-api'
import { useAuth } from '@/lib/skdr-auth'
import {
  loadPenyakitParameterRows,
  formatTriStateLabel,
  type PenyakitParameterRow,
  type TriStateChoice,
} from '@/lib/parameter-penyakit'
import {
  loadAlertTypeParameterRows,
  toTypeAlertSelectOptions,
  type AlertTypeParameterRow,
} from '@/lib/parameter-alert-type'
import { loadParameterTypeRows, type AlertParameterTypeRow } from '@/lib/parameter-type'
import {
  buildSeedJenisUnitPelaporRows,
  loadJenisUnitPelaporRows,
  toJenisUnitSelectOptions,
  type JenisUnitPelaporRow,
} from '@/lib/parameter-jenis-unit-pelapor'
import {
  buildParameterAlertRuleId,
  formatParameterAlertScopeLabel,
  loadParameterAlertRules,
  saveParameterAlertRules,
  type ParameterAlertRule,
  type ParameterAlertScope,
} from '@/lib/parameter-alert'

interface SelectOpt {
  value: string
  label: string
}

const AKTIF_OPTIONS: { label: string; value: TriStateChoice }[] = [
  { label: 'Ya', value: 'ya' },
  { label: 'Tidak', value: 'tidak' },
  { label: '-', value: '-' },
]

function buildDefaultParamValues(
  disease: PenyakitParameterRow | null,
  paramTypes: AlertParameterTypeRow[]
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const pt of paramTypes) {
    out[pt.alert_parameter] = ''
  }
  if (!disease) return out

  const lowerLookup: Record<string, string> = {
    comptu: disease.comptu || '',
    factor: disease.factor || '',
    min: disease.min_val || '',
    max: disease.max_val || '',
  }

  for (const pt of paramTypes) {
    const key = pt.alert_parameter.toLowerCase()
    if (lowerLookup[key]) {
      out[pt.alert_parameter] = lowerLookup[key]
    }
  }
  return out
}

export default function ParameterAlertView() {
  const { user } = useAuth()
  const userScope = user?.scope || null

  // Master reference datasets
  const [penyakitRows, setPenyakitRows] = useState<PenyakitParameterRow[]>([])
  const [alertTypeRows, setAlertTypeRows] = useState<AlertTypeParameterRow[]>([])
  const [paramTypeRows, setParamTypeRows] = useState<AlertParameterTypeRow[]>([])
  const [jenisUnitRows, setJenisUnitRows] = useState<JenisUnitPelaporRow[]>(() =>
    buildSeedJenisUnitPelaporRows()
  )
  const [savedRules, setSavedRules] = useState<ParameterAlertRule[]>([])
  const [initialLoading, setInitialLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Cascading wilayah & unit pelapor options
  const [provinces, setProvinces] = useState<SelectOpt[]>([])
  const [kabkotaList, setKabkotaList] = useState<SelectOpt[]>([])
  const [kecamatanList, setKecamatanList] = useState<SelectOpt[]>([])
  const [unitList, setUnitList] = useState<SelectOpt[]>([])
  const [geoLoading, setGeoLoading] = useState({
    prov: false,
    kab: false,
    kec: false,
    unit: false,
  })

  // Active Unit Pelapor filter state
  const [jenisUnit, setJenisUnit] = useState<string>('')
  const [provinsiId, setProvinsiId] = useState<string>('')
  const [kabkotaId, setKabkotaId] = useState<string>('')
  const [kecamatanId, setKecamatanId] = useState<string>('')
  const [unitPelapor, setUnitPelapor] = useState<string>('')

  // Disease selector state
  const [diseaseSearch, setDiseaseSearch] = useState('')
  const [selectedDiseaseCode, setSelectedDiseaseCode] = useState<string>('')

  // Alert rule form state for selected (scope + disease)
  const [typeAlert, setTypeAlert] = useState<string>('')
  const [paramValues, setParamValues] = useState<Record<string, string>>({})
  const [aktifStatus, setAktifStatus] = useState<TriStateChoice>('ya')
  const [saving, setSaving] = useState(false)

  // Load initial references + provinces
  const loadInitial = useCallback(async () => {
    setInitialLoading(true)
    setLoadError(null)
    setGeoLoading((s) => ({ ...s, prov: true }))
    try {
      const [disRes, alertTypeRes, paramTypeRes, jenisUnitRes, rulesRes, provRes] =
        await Promise.allSettled([
          loadPenyakitParameterRows(false),
          loadAlertTypeParameterRows(false),
          loadParameterTypeRows(false),
          loadJenisUnitPelaporRows(false),
          loadParameterAlertRules(),
          peFetch<{ data?: { id: number; name: string }[] }>('/api/v1/master/provinces'),
        ])

      if (disRes.status === 'fulfilled') {
        const list = disRes.value.filter((d) => !d.is_total)
        setPenyakitRows(list)
      }
      if (alertTypeRes.status === 'fulfilled') {
        setAlertTypeRows(alertTypeRes.value)
      }
      if (paramTypeRes.status === 'fulfilled') {
        setParamTypeRows(paramTypeRes.value)
      }
      if (jenisUnitRes.status === 'fulfilled') {
        setJenisUnitRows(jenisUnitRes.value)
      }
      if (rulesRes.status === 'fulfilled') {
        setSavedRules(rulesRes.value)
      }
      if (provRes.status === 'fulfilled' && Array.isArray(provRes.value?.data)) {
        const opts = provRes.value.data.map((p) => ({
          value: String(p.id),
          label: p.name,
        }))
        setProvinces(opts)
        if (userScope?.province_id) {
          setProvinsiId(String(userScope.province_id))
        }
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Sebagian data referensi Parameter Alert belum berhasil dimuat.'
      )
    } finally {
      setInitialLoading(false)
      setGeoLoading((s) => ({ ...s, prov: false }))
    }
  }, [userScope?.province_id])

  useEffect(() => {
    void loadInitial()
  }, [loadInitial])

  // Cascade Kab/Kota when Provinsi changes
  useEffect(() => {
    let active = true
    if (!provinsiId) {
      setKabkotaList([])
      setKabkotaId('')
      setKecamatanList([])
      setKecamatanId('')
      setUnitList([])
      setUnitPelapor('')
      return () => {
        active = false
      }
    }
    setGeoLoading((s) => ({ ...s, kab: true }))
    peFetch<{ data?: { id: number; name: string }[] }>(
      `/api/v1/master/kabkota?province_id=${encodeURIComponent(provinsiId)}`
    )
      .then((res) => {
        if (!active) return
        const list = Array.isArray(res?.data) ? res.data : []
        const opts = list.map((k) => ({ value: String(k.id), label: k.name }))
        setKabkotaList(opts)
        if (userScope?.kabkota_id && opts.some((o) => o.value === String(userScope.kabkota_id))) {
          setKabkotaId(String(userScope.kabkota_id))
        }
      })
      .catch(() => {
        if (active) setKabkotaList([])
      })
      .finally(() => {
        if (active) setGeoLoading((s) => ({ ...s, kab: false }))
      })
    return () => {
      active = false
    }
  }, [provinsiId, userScope?.kabkota_id])

  // Cascade Kecamatan when Kab/Kota changes
  useEffect(() => {
    let active = true
    if (!kabkotaId) {
      setKecamatanList([])
      setKecamatanId('')
      return () => {
        active = false
      }
    }
    setGeoLoading((s) => ({ ...s, kec: true }))
    const year = new Date().getFullYear()
    peFetch<{ kecamatan?: { value: string; label: string }[] }>(
      `/api/v1/analisa/opsi?sumber=ibs&prov=${encodeURIComponent(provinsiId)}&kab=${encodeURIComponent(
        kabkotaId
      )}&sy=${year}&sw=1&ey=${year}&ew=53`
    )
      .then((res) => {
        if (!active) return
        const list = Array.isArray(res?.kecamatan) ? res.kecamatan : []
        setKecamatanList(
          list
            .filter((r) => Boolean(r.value))
            .map((r) => ({ value: r.value, label: r.label || r.value }))
        )
      })
      .catch(() => {
        if (active) setKecamatanList([])
      })
      .finally(() => {
        if (active) setGeoLoading((s) => ({ ...s, kec: false }))
      })
    return () => {
      active = false
    }
  }, [provinsiId, kabkotaId])

  // Cascade Unit Pelapor when Kab/Kota or Kecamatan changes
  useEffect(() => {
    let active = true
    if (!kabkotaId && !kecamatanId) {
      setUnitList([])
      setUnitPelapor('')
      return () => {
        active = false
      }
    }
    setGeoLoading((s) => ({ ...s, unit: true }))
    const loadUnits = async () => {
      try {
        const year = new Date().getFullYear()
        if (kecamatanId) {
          const qs = new URLSearchParams({
            sumber: 'ibs',
            sy: String(year),
            sw: '1',
            ey: String(year),
            ew: '53',
            baris: 'wilayah',
            kolom: 'none',
            prov: provinsiId,
            kab: kabkotaId,
            kec: kecamatanId,
          })
          const piv = await peFetch<{ data?: (string | number)[][] }>(
            `/api/v1/analisa/pivot?${qs.toString()}`
          )
          if (!active) return
          const seen = new Set<string>()
          const opts: SelectOpt[] = []
          for (const row of piv?.data || []) {
            const label = String(row[0] || '').trim()
            if (!label || label === '(Tidak diketahui)' || label === '(Belum diisi)') continue
            if (!seen.has(label)) {
              seen.add(label)
              opts.push({ value: label, label })
            }
          }
          opts.sort((a, b) => a.label.localeCompare(b.label, 'id'))
          setUnitList(opts)
          return
        }

        const qs = new URLSearchParams()
        if (provinsiId) qs.set('province_id', provinsiId)
        if (kabkotaId) qs.set('kabkota_id', kabkotaId)
        const res = await peFetch<{ data?: { value: string; label: string }[] }>(
          `/api/v1/filters/units?${qs.toString()}`
        )
        if (!active) return
        const seen = new Set<string>()
        const opts: SelectOpt[] = []
        for (const item of res?.data || []) {
          const label = String(item.label || item.value || '').trim()
          if (!label || label === '(Tidak diketahui)' || label === '(Belum diisi)') continue
          if (!seen.has(label)) {
            seen.add(label)
            opts.push({ value: label, label })
          }
        }
        setUnitList(opts)
      } catch {
        if (active) setUnitList([])
      } finally {
        if (active) setGeoLoading((s) => ({ ...s, unit: false }))
      }
    }
    void loadUnits()
    return () => {
      active = false
    }
  }, [provinsiId, kabkotaId, kecamatanId])

  // Filter Unit Pelapor options gently if user picked Jenis Unit Pelapor (without hiding everything if naming differs)
  const filteredUnitOptions = useMemo(() => {
    if (!jenisUnit || unitList.length === 0) return unitList
    const kwMap: Record<string, string[]> = {
      Puskesmas: ['puskesmas', 'pkm'],
      'Rumah Sakit': ['rs ', 'rsud', 'rsup', 'rumah sakit', 'rsu ', 'rsia'],
      Klinik: ['klinik'],
      Laboratorium: ['lab', 'btkl', 'bblkm'],
      BKK: ['kkp', 'bkk', 'karantina'],
      PHEOC: ['pheoc'],
      'Dinas Kesehatan Provinsi': ['dinas', 'dinkes'],
      'Dinas Kesehatan Kabupaten': ['dinas', 'dinkes'],
      'Dinas Kesehatan': ['dinas', 'dinkes'],
    }
    const kws = kwMap[jenisUnit] || []
    if (kws.length === 0) return unitList
    const matched = unitList.filter((u) => {
      const low = u.label.toLowerCase()
      return kws.some((k) => low.includes(k))
    })
    return matched.length > 0 ? matched : unitList
  }, [jenisUnit, unitList])

  const activeParamTypes = useMemo(
    () => paramTypeRows.filter((p) => p.aktif_status === 'ya'),
    [paramTypeRows]
  )

  const currentScope: ParameterAlertScope = useMemo(
    () => ({
      jenis_unit: jenisUnit,
      provinsi_id: provinsiId,
      provinsi_name: provinces.find((p) => p.value === provinsiId)?.label || '',
      kabkota_id: kabkotaId,
      kabkota_name: kabkotaList.find((k) => k.value === kabkotaId)?.label || '',
      kecamatan_id: kecamatanId,
      kecamatan_name: kecamatanList.find((k) => k.value === kecamatanId)?.label || '',
      unit_pelapor: unitPelapor,
    }),
    [
      jenisUnit,
      provinsiId,
      provinces,
      kabkotaId,
      kabkotaList,
      kecamatanId,
      kecamatanList,
      unitPelapor,
    ]
  )

  const activeScopeLabel = useMemo(
    () => formatParameterAlertScopeLabel(currentScope),
    [currentScope]
  )

  const selectedDisease = useMemo(
    () => penyakitRows.find((d) => d.code === selectedDiseaseCode) || null,
    [penyakitRows, selectedDiseaseCode]
  )

  const activeRuleId = useMemo(
    () => (selectedDiseaseCode ? buildParameterAlertRuleId(currentScope, selectedDiseaseCode) : ''),
    [currentScope, selectedDiseaseCode]
  )

  const existingRule = useMemo(
    () => (activeRuleId ? savedRules.find((r) => r.id === activeRuleId) || null : null),
    [activeRuleId, savedRules]
  )

  // Map of configured disease codes in current scope (for status badge inside List Penyakit)
  const configuredInScopeSet = useMemo(() => {
    const set = new Set<string>()
    for (const r of savedRules) {
      if (
        r.jenis_unit === currentScope.jenis_unit &&
        r.provinsi_id === currentScope.provinsi_id &&
        r.kabkota_id === currentScope.kabkota_id &&
        r.kecamatan_id === currentScope.kecamatan_id &&
        r.unit_pelapor === currentScope.unit_pelapor
      ) {
        set.add(r.penyakit_code)
      }
    }
    return set
  }, [savedRules, currentScope])

  // Sync editor fields whenever selected disease or scope changes
  useEffect(() => {
    if (!selectedDisease) {
      setTypeAlert('')
      setParamValues({})
      setAktifStatus('ya')
      return
    }
    const defaults = buildDefaultParamValues(selectedDisease, activeParamTypes)
    if (existingRule) {
      setTypeAlert(existingRule.type_alert || selectedDisease.type_alert || '')
      setParamValues({ ...defaults, ...existingRule.params })
      setAktifStatus(existingRule.aktif_status)
    } else {
      setTypeAlert(selectedDisease.type_alert || '')
      setParamValues(defaults)
      setAktifStatus(selectedDisease.aktif_status || 'ya')
    }
  }, [selectedDisease, existingRule, activeParamTypes])

  const filteredDiseases = useMemo(() => {
    const q = diseaseSearch.trim().toLowerCase()
    if (!q) return penyakitRows
    return penyakitRows.filter((d) =>
      [d.nama_penyakit, d.title, d.kode_sms, d.code].join(' ').toLowerCase().includes(q)
    )
  }, [penyakitRows, diseaseSearch])

  const handleResetFilters = () => {
    setJenisUnit('')
    if (!userScope?.province_id) setProvinsiId('')
    if (!userScope?.kabkota_id) setKabkotaId('')
    setKecamatanId('')
    setUnitPelapor('')
  }

  const handleResetEditorToDefault = () => {
    if (!selectedDisease) return
    setTypeAlert(selectedDisease.type_alert || '')
    setParamValues(buildDefaultParamValues(selectedDisease, activeParamTypes))
    setAktifStatus(selectedDisease.aktif_status || 'ya')
    ttdkToast.info(`Isian dikembalikan ke bawaan parameter ${selectedDisease.nama_penyakit}.`)
  }

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDisease) {
      ttdkToast.error('Silakan pilih penyakit terlebih dahulu dari List Penyakit.')
      return
    }

    const cleanParams: Record<string, string> = {}
    for (const pt of activeParamTypes) {
      const val = String(paramValues[pt.alert_parameter] || '').trim()
      if (val) cleanParams[pt.alert_parameter] = val
    }

    const nextRule: ParameterAlertRule = {
      ...currentScope,
      id: buildParameterAlertRuleId(currentScope, selectedDisease.code),
      penyakit_code: selectedDisease.code,
      penyakit_name: selectedDisease.nama_penyakit,
      kode_sms: selectedDisease.kode_sms,
      type_alert: typeAlert,
      params: cleanParams,
      aktif_status: aktifStatus,
      updated_at: new Date().toISOString(),
    }

    const exists = savedRules.some((r) => r.id === nextRule.id)
    const nextRules = exists
      ? savedRules.map((r) => (r.id === nextRule.id ? nextRule : r))
      : [nextRule, ...savedRules]

    setSaving(true)
    try {
      await saveParameterAlertRules(nextRules)
      setSavedRules(nextRules)
      ttdkToast.success(
        `Parameter Alert untuk ${selectedDisease.nama_penyakit} (${activeScopeLabel}) berhasil disimpan.`
      )
    } catch (err) {
      ttdkToast.error(
        err instanceof Error
          ? err.message
          : 'Konfigurasi Parameter Alert belum berhasil disimpan.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteRule = async (rule: ParameterAlertRule) => {
    const nextRules = savedRules.filter((r) => r.id !== rule.id)
    setSaving(true)
    try {
      await saveParameterAlertRules(nextRules)
      setSavedRules(nextRules)
      ttdkToast.success(`Konfigurasi Parameter Alert ${rule.penyakit_name} berhasil dihapus.`)
    } catch (err) {
      ttdkToast.error(
        err instanceof Error ? err.message : 'Konfigurasi Parameter Alert belum berhasil dihapus.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleSelectSavedRule = (rule: ParameterAlertRule) => {
    setJenisUnit(rule.jenis_unit)
    setProvinsiId(rule.provinsi_id)
    setKabkotaId(rule.kabkota_id)
    setKecamatanId(rule.kecamatan_id)
    setUnitPelapor(rule.unit_pelapor)
    setSelectedDiseaseCode(rule.penyakit_code)
  }

  const hasCustomFilter = Boolean(
    jenisUnit ||
      (!userScope?.province_id && provinsiId) ||
      (!userScope?.kabkota_id && kabkotaId) ||
      kecamatanId ||
      unitPelapor
  )

  return (
    <div className="skdr-page px-4 py-6 sm:px-8" data-testid="parameter-alert-view">
      <PageHeader
        eyebrow="Konfigurasi · Parameter Umum"
        title="Parameter Alert"
        subtitle="Atur cakupan Unit Pelapor dan pilih penyakit dari daftar untuk menyesuaikan metode deteksi serta ambang Parameter Alert SKDR."
      />

      {loadError && (
        <TtdkAlert
          variant="warning"
          appearance="soft"
          rounded="md"
          title="Perhatian Sinkronisasi Data"
          description={loadError}
        />
      )}

      {/* Main SATUSEHAT Tabbed Card: Unit Pelapor + List Penyakit */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        bodyStyle={{ padding: 0 }}
        className="overflow-hidden bg-white"
      >
        {/* Clean SATUSEHAT Section Tab Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ttdk-stroke-subtle)] px-5 pt-4">
          <div className="flex items-center gap-6">
            <div className="inline-flex items-center gap-2 border-b-2 border-[var(--ttdk-brand-strong)] pb-3 text-sm font-bold text-[#0d6b67]">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>Unit Pelapor</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-3">
            <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full" dot>
              Cakupan: {activeScopeLabel}
            </TtdkBadge>
            {hasCustomFilter && (
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="sm"
                rounded="lg"
                onClick={handleResetFilters}
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Reset Filter
              </TtdkButton>
            )}
          </div>
        </div>

        {/* Two-Column Balanced SATUSEHAT Layout: Left (Filter Unit Pelapor) + Right (List Penyakit) */}
        <div className="grid grid-cols-1 divide-y divide-[var(--ttdk-stroke-subtle)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left Column: 5 Cascading Unit Pelapor Dropdowns */}
          <div className="space-y-4 p-5 lg:col-span-5">
            <div>
              <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
                Filter Unit Pelapor
              </TtdkText>
              <TtdkText as="p" size="xs" className="mt-0.5 text-[var(--ttdk-text-icon-secondary)]">
                Pilih jenjang wilayah dan unit pelapor secara berjenjang, atau biarkan kosong untuk cakupan nasional.
              </TtdkText>
            </div>

            <div className="space-y-4">
              <TtdkSelectbox
                label="Jenis Unit Pelapor"
                optional
                searchable
                clearable
                size="md"
                rounded="md"
                block
                placeholder="Pilih jenis unit pelapor"
                options={toJenisUnitSelectOptions(jenisUnitRows, jenisUnit)}
                value={jenisUnit}
                onChange={(val) => {
                  setJenisUnit(val ? String(val) : '')
                  setUnitPelapor('')
                }}
              />

              <TtdkSelectbox
                label="Provinsi"
                optional
                searchable
                clearable={!userScope?.province_id}
                disabled={geoLoading.prov || Boolean(userScope?.province_id)}
                size="md"
                rounded="md"
                block
                placeholder={geoLoading.prov ? 'Memuat daftar provinsi...' : 'Pilih provinsi'}
                options={provinces}
                value={provinsiId}
                onChange={(val) => {
                  setProvinsiId(val ? String(val) : '')
                  setKabkotaId('')
                  setKecamatanId('')
                  setUnitPelapor('')
                }}
              />

              <TtdkSelectbox
                label="Kab/Kota"
                optional
                searchable
                clearable={!userScope?.kabkota_id}
                disabled={!provinsiId || geoLoading.kab || Boolean(userScope?.kabkota_id)}
                size="md"
                rounded="md"
                block
                placeholder={
                  !provinsiId
                    ? 'Pilih provinsi terlebih dahulu'
                    : geoLoading.kab
                    ? 'Memuat daftar kab/kota...'
                    : 'Pilih kab/kota'
                }
                options={kabkotaList}
                value={kabkotaId}
                onChange={(val) => {
                  setKabkotaId(val ? String(val) : '')
                  setKecamatanId('')
                  setUnitPelapor('')
                }}
              />

              <TtdkSelectbox
                label="Kecamatan"
                optional
                searchable
                clearable
                disabled={!kabkotaId || geoLoading.kec}
                size="md"
                rounded="md"
                block
                placeholder={
                  !kabkotaId
                    ? 'Pilih kab/kota terlebih dahulu'
                    : geoLoading.kec
                    ? 'Memuat daftar kecamatan...'
                    : 'Pilih kecamatan'
                }
                options={kecamatanList}
                value={kecamatanId}
                onChange={(val) => {
                  setKecamatanId(val ? String(val) : '')
                  setUnitPelapor('')
                }}
              />

              <TtdkSelectbox
                label="Unit Pelapor"
                optional
                searchable
                clearable
                disabled={(!kabkotaId && !kecamatanId) || geoLoading.unit}
                size="md"
                rounded="md"
                block
                placeholder={
                  !kabkotaId && !kecamatanId
                    ? 'Pilih kab/kota atau kecamatan terlebih dahulu'
                    : geoLoading.unit
                    ? 'Memuat unit pelapor...'
                    : filteredUnitOptions.length === 0
                    ? 'Belum ada unit pelapor pada wilayah ini'
                    : 'Pilih unit pelapor'
                }
                options={filteredUnitOptions}
                value={unitPelapor}
                onChange={(val) => setUnitPelapor(val ? String(val) : '')}
              />
            </div>
          </div>

          {/* Right Column: Clean SATUSEHAT Interactive List Penyakit */}
          <div className="flex flex-col p-5 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
                  List Penyakit
                </TtdkText>
                <TtdkText as="p" size="xs" className="mt-0.5 text-[var(--ttdk-text-icon-secondary)]">
                  Pilih penyakit potensial KLB untuk melihat atau mengubah konfigurasi Parameter Alert.
                </TtdkText>
              </div>
              <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
                {filteredDiseases.length} dari {penyakitRows.length} penyakit
              </TtdkBadge>
            </div>

            <div className="mt-3">
              <TtdkInput
                size="sm"
                rounded="lg"
                block
                placeholder="Cari nama penyakit, kode SMS, atau kode sindrom..."
                value={diseaseSearch}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setDiseaseSearch(e.target.value)
                }
                iconLeft={<Search className="h-4 w-4 text-[var(--ttdk-text-icon-secondary)]" />}
                iconRight={
                  diseaseSearch ? (
                    <button
                      type="button"
                      aria-label="Bersihkan pencarian penyakit"
                      onClick={() => setDiseaseSearch('')}
                      className="rounded-full p-0.5 text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-bg-base-secondary)] hover:text-[#141313]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : undefined
                }
              />
            </div>

            {/* Clean Bordered SATUSEHAT Listbox */}
            <div
              role="listbox"
              aria-label="List Penyakit"
              data-testid="parameter-alert-disease-list"
              className="mt-3 flex-1 overflow-y-auto rounded-[var(--ttdk-radius-sm,8px)] border border-[var(--ttdk-stroke-subtle)] bg-[#fcfdfd] divide-y divide-[var(--ttdk-stroke-subtle)] max-h-[386px]"
            >
              {initialLoading ? (
                <div className="flex items-center justify-center gap-2.5 py-16 text-xs font-medium text-[var(--ttdk-text-icon-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--ttdk-brand-strong)]" />
                  <span>Memuat daftar penyakit...</span>
                </div>
              ) : filteredDiseases.length === 0 ? (
                <div className="px-4 py-12 text-center text-xs text-[var(--ttdk-text-icon-secondary)]">
                  Tidak ada penyakit yang cocok dengan kata kunci &ldquo;{diseaseSearch}&rdquo;.
                </div>
              ) : (
                filteredDiseases.map((disease) => {
                  const isSelected = disease.code === selectedDiseaseCode
                  const hasCustomRule = configuredInScopeSet.has(disease.code)
                  const smsLabel = disease.kode_sms ? disease.kode_sms : disease.code

                  return (
                    <button
                      key={disease.code}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => setSelectedDiseaseCode(disease.code)}
                      className={`group flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#e1fbfa]/70 text-[#0d6b67]'
                          : 'bg-white text-[#141313] hover:bg-[#f7f8f9]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex h-7 w-9 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                            isSelected
                              ? 'bg-[#0d6b67] text-white'
                              : 'bg-[#f1f3f5] text-[#4a4f53] group-hover:bg-[#e1fbfa] group-hover:text-[#0d6b67]'
                          }`}
                        >
                          {smsLabel}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-semibold leading-snug">
                            {disease.nama_penyakit}
                            {disease.kode_sms ? ` - ${disease.kode_sms}` : ''}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ttdk-text-icon-secondary)]">
                            <span className="font-mono">{disease.code}</span>
                            {disease.type_alert && (
                              <>
                                <span>·</span>
                                <span>Default: {disease.type_alert}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {hasCustomRule && (
                          <TtdkBadge variant="primary" appearance="soft" size="sm" rounded="full">
                            Terkonfigurasi
                          </TtdkBadge>
                        )}
                        {isSelected && (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0d6b67] text-white">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </TtdkCard>

      {/* Dynamic Parameter Alert Configuration Card for Selected Scope & Disease */}
      <TtdkCard variant="bordered" rounded="md" className="bg-white">
        {!selectedDisease ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e1fbfa] text-[#0d6b67]">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
            </span>
            <TtdkText as="h3" size="sm" weight="bold" className="text-[#141313]">
              Pilih Penyakit pada List Penyakit
            </TtdkText>
            <TtdkText
              as="p"
              size="xs"
              className="max-w-md text-[var(--ttdk-text-icon-secondary)]"
            >
              Klik salah satu penyakit di daftar atas untuk melihat dan menyesuaikan metode Alert Type serta nilai Parameter Alert pada cakupan <strong>{activeScopeLabel}</strong>.
            </TtdkText>
          </div>
        ) : (
          <form onSubmit={handleSaveRule} className="space-y-6" noValidate>
            <div className="flex flex-col gap-3 border-b border-[var(--ttdk-stroke-subtle)] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#0d6b67]" aria-hidden="true" />
                  <TtdkText as="h2" size="md" weight="bold" className="text-[#141313]">
                    Konfigurasi Parameter Alert — {selectedDisease.nama_penyakit}
                    {selectedDisease.kode_sms ? ` (${selectedDisease.kode_sms})` : ''}
                  </TtdkText>
                </div>
                <TtdkText as="p" size="xs" className="mt-1 text-[var(--ttdk-text-icon-secondary)]">
                  Cakupan aktif: <strong className="text-[#141313]">{activeScopeLabel}</strong>
                  {existingRule
                    ? ' · Menggunakan konfigurasi khusus tersimpan.'
                    : ' · Menampilkan nilai bawaan dari Parameter Penyakit.'}
                </TtdkText>
              </div>
              <TtdkBadge
                variant={existingRule ? 'primary' : 'neutral'}
                appearance="soft"
                size="sm"
                rounded="full"
                dot={Boolean(existingRule)}
              >
                {existingRule ? 'Aturan Khusus Aktif' : 'Bawaan Standar'}
              </TtdkBadge>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <TtdkSelectbox
                label="Type Alert"
                optional
                searchable
                clearable
                size="md"
                rounded="md"
                block
                placeholder="Pilih metode Type Alert"
                helperText="Mengacu pada Parameter Umum → Alert Type yang berstatus aktif"
                options={toTypeAlertSelectOptions(alertTypeRows, typeAlert)}
                value={typeAlert}
                onChange={(val) => setTypeAlert(val ? String(val) : '')}
              />

              <div className="ttdk-form-item">
                <span className="ttdk-form-label">Aktif</span>
                <div
                  role="radiogroup"
                  aria-label="Aktif"
                  className="flex min-h-[48px] flex-wrap items-center gap-6 rounded-[var(--ttdk-radius-sm,8px)] border border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-primary)] px-4 py-2"
                >
                  {AKTIF_OPTIONS.map((opt) => (
                    <TtdkRadio
                      key={opt.value}
                      name="param_alert_aktif"
                      value={opt.value}
                      size="md"
                      variant="primary"
                      label={opt.label}
                      checked={aktifStatus === opt.value}
                      onChange={(checked) => {
                        if (checked) setAktifStatus(opt.value)
                      }}
                    />
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-[var(--ttdk-text-icon-secondary)]">
                  Tentukan apakah aturan peringatan dini ini aktif diterapkan pada cakupan terpilih.
                </p>
              </div>
            </div>

            {/* Dynamic Parameter Type Inputs (CompTu, Factor, Max, Min, NumTu, NumYears, Percent, Probab, Smooth) */}
            <section className="space-y-4 border-t border-[var(--ttdk-stroke-subtle)] pt-5">
              <div>
                <TtdkText as="h3" size="sm" weight="bold" className="text-[#141313]">
                  Nilai Parameter Perhitungan Alert
                </TtdkText>
                <TtdkText as="p" size="xs" className="mt-0.5 text-[var(--ttdk-text-icon-secondary)]">
                  Daftar parameter disinkronkan langsung dari Parameter Umum → Parameter Type berstatus aktif.
                </TtdkText>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {activeParamTypes.map((pt) => (
                  <TtdkInput
                    key={pt.id}
                    label={pt.alert_parameter}
                    optional
                    size="md"
                    rounded="md"
                    block
                    placeholder={`Masukkan nilai ${pt.alert_parameter}`}
                    value={paramValues[pt.alert_parameter] ?? ''}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setParamValues((prev) => ({
                        ...prev,
                        [pt.alert_parameter]: e.target.value,
                      }))
                    }
                  />
                ))}
              </div>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ttdk-stroke-subtle)] pt-5">
              <TtdkButton
                type="button"
                variant="neutral"
                appearance="outline"
                size="md"
                rounded="lg"
                disabled={saving}
                onClick={handleResetEditorToDefault}
              >
                <RotateCcw className="mr-1.5 h-4 w-4" />
                Gunakan Bawaan Penyakit
              </TtdkButton>

              <div className="flex flex-wrap items-center gap-2">
                {existingRule && (
                  <TtdkButton
                    type="button"
                    variant="danger"
                    appearance="outline"
                    size="md"
                    rounded="lg"
                    disabled={saving}
                    onClick={() => handleDeleteRule(existingRule)}
                  >
                    <Trash2 className="mr-1.5 h-4 w-4" />
                    Hapus Aturan
                  </TtdkButton>
                )}
                <TtdkButton
                  type="submit"
                  variant="primary"
                  appearance="solid"
                  size="md"
                  rounded="lg"
                  loading={saving}
                  data-testid="parameter-alert-save-btn"
                >
                  <Save className="mr-1.5 h-4 w-4" />
                  Simpan Konfigurasi
                </TtdkButton>
              </div>
            </div>
          </form>
        )}
      </TtdkCard>

      {/* Saved Custom Parameter Alert Rules Table */}
      <TtdkCard
        variant="bordered"
        rounded="md"
        bodyStyle={{ padding: 0 }}
        className="overflow-hidden bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ttdk-stroke-subtle)] px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#0d6b67]" aria-hidden="true" />
            <TtdkText as="h2" size="sm" weight="bold" className="text-[#141313]">
              Daftar Konfigurasi Parameter Alert Tersimpan
            </TtdkText>
          </div>
          <TtdkBadge variant="neutral" appearance="soft" size="sm" rounded="full">
            {savedRules.length} aturan
          </TtdkBadge>
        </div>

        <div className="overflow-x-auto">
          <TtdkTable
            variant="default"
            size="md"
            shadow="none"
            rounded="none"
            hoverable
            className="!border-0"
          >
            <TtdkTableHeader>
              <TtdkTableRow className="bg-[var(--ttdk-bg-base-secondary)]">
                <TtdkTableHead>Cakupan Unit Pelapor</TtdkTableHead>
                <TtdkTableHead>Penyakit</TtdkTableHead>
                <TtdkTableHead width="160px">Type Alert</TtdkTableHead>
                <TtdkTableHead>Parameter Aktif</TtdkTableHead>
                <TtdkTableHead align="center" width="110px">
                  Aktif
                </TtdkTableHead>
                <TtdkTableHead align="center" width="160px">
                  Aksi
                </TtdkTableHead>
              </TtdkTableRow>
            </TtdkTableHeader>
            <TtdkTableBody>
              {savedRules.length === 0 ? (
                <TtdkTableRow>
                  <TtdkTableCell colSpan={6} className="py-10 text-center">
                    <TtdkText
                      as="p"
                      size="xs"
                      className="text-[var(--ttdk-text-icon-secondary)]"
                    >
                      Belum ada aturan Parameter Alert khusus yang disimpan. Pilih Unit Pelapor dan Penyakit di atas untuk menambahkan konfigurasi.
                    </TtdkText>
                  </TtdkTableCell>
                </TtdkTableRow>
              ) : (
                savedRules.map((rule) => {
                  const paramSummary = Object.entries(rule.params)
                    .map(([k, v]) => `${k}=${v}`)
                    .join(', ')
                  const badgeVariant =
                    rule.aktif_status === 'ya'
                      ? 'primary'
                      : rule.aktif_status === 'tidak'
                      ? 'danger'
                      : 'neutral'
                  return (
                    <TtdkTableRow key={rule.id}>
                      <TtdkTableCell>
                        <span className="text-[13px] font-medium text-[#141313]">
                          {formatParameterAlertScopeLabel(rule)}
                        </span>
                      </TtdkTableCell>
                      <TtdkTableCell>
                        <span className="text-[13px] font-semibold text-[#141313]">
                          {rule.penyakit_name}
                          {rule.kode_sms ? ` (${rule.kode_sms})` : ''}
                        </span>
                      </TtdkTableCell>
                      <TtdkTableCell>
                        <span className="font-mono text-xs font-semibold text-[#0d6b67]">
                          {rule.type_alert || '—'}
                        </span>
                      </TtdkTableCell>
                      <TtdkTableCell>
                        <span className="font-mono text-xs text-[var(--ttdk-text-icon-secondary)]">
                          {paramSummary || '—'}
                        </span>
                      </TtdkTableCell>
                      <TtdkTableCell align="center">
                        <TtdkBadge
                          variant={badgeVariant}
                          appearance="soft"
                          size="sm"
                          rounded="full"
                          dot={rule.aktif_status !== '-'}
                        >
                          {formatTriStateLabel(rule.aktif_status)}
                        </TtdkBadge>
                      </TtdkTableCell>
                      <TtdkTableCell align="center">
                        <div className="inline-flex items-center gap-1.5">
                          <TtdkButton
                            type="button"
                            variant="primary"
                            appearance="outline"
                            size="sm"
                            rounded="lg"
                            onClick={() => handleSelectSavedRule(rule)}
                          >
                            Edit
                          </TtdkButton>
                          <TtdkButton
                            type="button"
                            variant="danger"
                            appearance="outline"
                            size="sm"
                            rounded="lg"
                            disabled={saving}
                            onClick={() => handleDeleteRule(rule)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </TtdkButton>
                        </div>
                      </TtdkTableCell>
                    </TtdkTableRow>
                  )
                })
              )}
            </TtdkTableBody>
          </TtdkTable>
        </div>
      </TtdkCard>
    </div>
  )
}
