import { useState, useMemo } from 'react'
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceArea, PieChart, Pie, Cell,
  ComposedChart, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts'

// ── Icons (Simple SVGs) ──────────────────────────────────────────────────────
const Icons = {
  Temp: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/></svg>
  ),
  Hum: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>
  ),
  Pres: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
  ),
  Iaq: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M12 12v9"/><path d="m8 17 4 4 4-4"/></svg>
  ),
  Eco2: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20"/><path d="m5 15 7 7 7-7"/></svg>
  ),
  Voc: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 22h20"/><path d="M5 22v-5a7 7 0 0 1 14 0v5"/><path d="M9 22v-2"/><path d="M15 22v-2"/></svg>
  ),
  Gas: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20"/><path d="M5 12h14"/><path d="m5 15 7 7 7-7"/><path d="m19 9-7-7-7 7"/></svg>
  ),
  Live: () => (
    <div className="live-indicator">
      <div className="live-dot" />
      <span>LIVE</span>
    </div>
  )
}

// ── Constants ────────────────────────────────────────────────────────────────
const GROUP_COLORS = { 1: '#f97316', 2: '#38bdf8', 3: '#a78bfa', 4: '#34d399' }
const GROUP_NAMES  = { 1: 'Grupo 1', 2: 'Grupo 2', 3: 'Grupo 3', 4: 'Grupo 4' }

const IAQ_ZONES = [
  { y1: 0,   y2: 50,  fill: '#22c55e', label: 'Excelente' },
  { y1: 50,  y2: 100, fill: '#86efac', label: 'Bueno' },
  { y1: 100, y2: 150, fill: '#fde047', label: 'Leve' },
  { y1: 150, y2: 200, fill: '#fb923c', label: 'Moderado' },
  { y1: 200, y2: 250, fill: '#f87171', label: 'Elevado' },
  { y1: 250, y2: 350, fill: '#dc2626', label: 'Severo' },
  { y1: 350, y2: 500, fill: '#7f1d1d', label: 'Extremo' },
]

const QUALITY_COLORS = {
  'Excelente':              '#22c55e',
  'Bueno':                  '#86efac',
  'Leve Contaminacion':     '#fde047',
  'Contaminacion Moderada': '#fb923c',
  'Contaminacion Elevada':  '#f87171',
  'Severa Contaminacion':   '#dc2626',
  'Extrema Contaminacion':  '#7f1d1d',
}

function iaqColor(val) {
  if (val == null) return '#94a3b8'
  if (val <= 50)  return '#22c55e'
  if (val <= 100) return '#86efac'
  if (val <= 150) return '#fde047'
  if (val <= 200) return '#fb923c'
  if (val <= 250) return '#f87171'
  if (val <= 350) return '#dc2626'
  return '#7f1d1d'
}

const fmtTime = (ts) =>
  new Date(ts).toLocaleString('es-MX', {
    month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit',
  })

const fmtShortTime = (ts) =>
  new Date(ts).toLocaleTimeString('es-MX', {
    hour: '2-digit', minute: '2-digit',
  })

// ── Shared UI pieces ─────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  
  return (
    <div className="tooltip">
      <p className="tooltip-label">{label}</p>
      {payload.map((p) => {
        const groupKey = p.dataKey.split('_')[0]; // e.g. "g1"
        const groupTime = p.payload[`${groupKey}_time`];
        return (
          <div key={p.dataKey} className="tooltip-item" style={{ color: p.color, marginBottom: '4px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontWeight: 600 }}>{p.name}:</span>
              {groupTime && <span style={{ fontSize: '0.65rem', opacity: 0.8 }}>🕒 {groupTime}</span>}
            </div>
            <strong style={{ fontSize: '0.95rem' }}>
              {p.value != null ? Number(p.value).toLocaleString('es-MX') : '—'}{p.unit && ` ${p.unit}`}
            </strong>
          </div>
        );
      })}
    </div>
  )
}

function StatCard({ label, value, unit, accent, sub, icon: Icon, trend }) {
  return (
    <div className="stat-card" style={{ color: accent }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span className="stat-label">{label}</span>
        {Icon && <Icon />}
      </div>
      <div className="stat-value">
        {value ?? '—'}<span className="stat-unit">{unit}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {sub && <span className="stat-sub">{sub}</span>}
        {trend !== undefined && (
          <span className={`trend-indicator ${trend >= 0 ? 'trend-up' : 'trend-down'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
    </div>
  )
}

function ChartCard({ title, children, note, icon: Icon }) {
  return (
    <div className="chart-card">
      <h3 className="chart-title">
        {Icon && <Icon />}
        {title}
      </h3>
      {children}
      {note && <p className="chart-note">{note}</p>}
    </div>
  )
}

function IaqLegend() {
  return (
    <div className="iaq-legend">
      {IAQ_ZONES.map((z) => (
        <span key={z.label} className="iaq-badge"
          style={{ background: z.fill + '22', borderColor: z.fill, color: z.fill }}>
          {z.y1}–{z.y2} {z.label}
        </span>
      ))}
    </div>
  )
}

// ── Comparison View ───────────────────────────────────────────────────────────
function ComparisonView({ groups }) {
  const activeGroups = useMemo(
    () => Object.entries(groups).filter(([, g]) => g.data.length > 0),
    [groups]
  )

  const compData = useMemo(() => {
    const maxLen = Math.max(0, ...activeGroups.map(([, g]) => g.data.length))
    return Array.from({ length: maxLen }, (_, i) => {
      const pt = { index: `Lectura #${i + 1}` }
      activeGroups.forEach(([num, g]) => {
        const r = g.data[i]
        if (r) {
          pt[`g${num}_temp`] = r.temperatura != null ? +r.temperatura.toFixed(2) : null
          pt[`g${num}_hum`]  = r.humedad     != null ? +r.humedad.toFixed(2)     : null
          pt[`g${num}_iaq`]  = r.iaq         != null ? +r.iaq.toFixed(1)         : null
          pt[`g${num}_eco2`] = r.eco2        != null ? +r.eco2.toFixed(1)        : null
          pt[`g${num}_pres`] = r.presion     != null ? +r.presion.toFixed(2)     : null
          pt[`g${num}_alt`]  = r.altura      != null ? +r.altura.toFixed(1)      : null
          pt[`g${num}_gas`]  = r.gas
          pt[`g${num}_time`] = fmtShortTime(r.created_at)
        }
      })
      return pt
    })
  }, [activeGroups])

  const statsData = useMemo(
    () =>
      activeGroups.map(([num, g]) => {
        const getStat = (key, fn) => {
          const vals = g.data.map((r) => r[key]).filter((v) => v != null)
          return vals.length ? fn(...vals) : null
        }
        return {
          grupo: `G${num}`,
          tempMax: getStat('temperatura', Math.max),
          iaqMax:  getStat('iaq', Math.max),
          eco2Max: getStat('eco2', Math.max),
          iaqAvg:  getStat('iaq', (...a) => a.reduce((s,v)=>s+v,0)/a.length),
        }
      }),
    [activeGroups]
  )

  const tickEvery = Math.max(1, Math.floor(compData.length / 10))
  const xTicks = compData.filter((_, i) => i % tickEvery === 0).map((d) => d.index)

  if (!activeGroups.length)
    return <p className="no-data">No hay datos disponibles para ningún grupo en este rango.</p>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="group-summary-grid">
        {activeGroups.map(([num, g]) => {
          const last = g.data[g.data.length - 1]
          const stats = statsData.find((a) => a.grupo === `G${num}`)
          return (
            <div key={num} className="group-summary-card"
              style={{ borderLeftColor: GROUP_COLORS[+num] }}>
              <span className="group-summary-name" style={{ color: GROUP_COLORS[+num] }}>
                Grupo {num}
              </span>
              <div className="group-summary-stats">
                <span><strong>{g.data.length}</strong> registros</span>
                <span>IAQ Máx: <strong style={{ color: iaqColor(stats?.iaqMax) }}>{stats?.iaqMax?.toFixed(0) ?? '—'}</strong></span>
                <span style={{ color: QUALITY_COLORS[last?.calidad_aire] ?? '#94a3b8' }}>
                  {last?.calidad_aire ?? 'Sin datos'}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="charts-grid">
        <ChartCard title="Valores Máximos de IAQ por Grupo" icon={Icons.Iaq}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={statsData} layout="vertical" margin={{ left: 10, right: 30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
              <XAxis type="number" domain={[0, 500]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis dataKey="grupo" type="category" tick={{ fontSize: 12, fill: '#f1f5f9', fontWeight: 700 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 12 }} />
              <Bar dataKey="iaqMax" name="IAQ Máx" radius={[0, 4, 4, 0]}>
                {statsData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={iaqColor(entry.iaqMax)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="IAQ Histórico por Grupo" icon={Icons.Iaq}>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={compData} syncId="comp_sync">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="index" ticks={xTicks} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis domain={[0, 500]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ paddingTop: 10 }} />
              {IAQ_ZONES.map((z) => (
                <ReferenceArea key={z.label} y1={z.y1} y2={z.y2} fill={z.fill} fillOpacity={0.05} />
              ))}
              {activeGroups.map(([num]) => (
                <Line key={num} type="monotone" dataKey={`g${num}_iaq`}
                  name={GROUP_NAMES[+num]}
                  stroke={GROUP_COLORS[+num]} strokeWidth={3} dot={false} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
          <IaqLegend />
        </ChartCard>

        <ChartCard title="Temperatura por Grupo (°C)" icon={Icons.Temp}>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={compData} syncId="comp_sync">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="index" ticks={xTicks} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} unit="°C" />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ paddingTop: 10 }} />
              {activeGroups.map(([num]) => (
                <Line key={num} type="monotone" dataKey={`g${num}_temp`}
                  name={GROUP_NAMES[+num]} unit="°C"
                  stroke={GROUP_COLORS[+num]} strokeWidth={3} dot={false} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Humedad por Grupo (%)" icon={Icons.Hum}>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={compData} syncId="comp_sync">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="index" ticks={xTicks} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} unit="%" />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ paddingTop: 10 }} />
              {activeGroups.map(([num]) => (
                <Line key={num} type="monotone" dataKey={`g${num}_hum`}
                  name={GROUP_NAMES[+num]} unit="%"
                  stroke={GROUP_COLORS[+num]} strokeWidth={3} dot={false} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Niveles de eCO₂ por Grupo (ppm)" icon={Icons.Eco2}>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={compData} syncId="comp_sync">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="index" ticks={xTicks} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} unit=" ppm" />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ paddingTop: 10 }} />
              {activeGroups.map(([num]) => (
                <Area key={num} type="monotone" dataKey={`g${num}_eco2`}
                  name={GROUP_NAMES[+num]} unit=" ppm"
                  stroke={GROUP_COLORS[+num]} fill={GROUP_COLORS[+num]} fillOpacity={0.1} strokeWidth={2} dot={false} connectNulls />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* NUEVO: Presión en Comparativa */}
        <ChartCard title="Presión Atmosférica por Grupo (hPa)" icon={Icons.Pres}>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={compData} syncId="comp_sync">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="index" ticks={xTicks} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} unit=" hPa" />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ paddingTop: 10 }} />
              {activeGroups.map(([num]) => (
                <Line key={num} type="monotone" dataKey={`g${num}_pres`}
                  name={GROUP_NAMES[+num]} unit=" hPa"
                  stroke={GROUP_COLORS[+num]} strokeWidth={2} dot={false} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* NUEVO: Altura en Comparativa */}
        <ChartCard title="Altitud por Grupo (m)" icon={Icons.Pres}>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={compData} syncId="comp_sync">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="index" ticks={xTicks} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} unit=" m" />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ paddingTop: 10 }} />
              {activeGroups.map(([num]) => (
                <Line key={num} type="monotone" dataKey={`g${num}_alt`}
                  name={GROUP_NAMES[+num]} unit=" m"
                  stroke={GROUP_COLORS[+num]} strokeWidth={2} dot={false} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* NUEVO: Gas en Comparativa */}
        <ChartCard title="Resistencia del Gas por Grupo (Ω)" icon={Icons.Gas}>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={compData} syncId="comp_sync">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="index" ticks={xTicks} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ paddingTop: 10 }} />
              {activeGroups.map(([num]) => (
                <Line key={num} type="monotone" dataKey={`g${num}_gas`}
                  name={GROUP_NAMES[+num]} unit=" Ω"
                  stroke={GROUP_COLORS[+num]} strokeWidth={2} dot={false} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

      </div>
    </div>
  )
}

// ── Group Detail View ─────────────────────────────────────────────────────────
function GroupDetailView({ groupNum, groupData }) {
  const { data, error } = groupData

  const chartData = useMemo(
    () =>
      data.map((r) => ({
        time:        fmtTime(r.created_at),
        hour:        new Date(r.created_at).getHours(),
        temperatura: r.temperatura != null ? +r.temperatura.toFixed(2) : null,
        humedad:     r.humedad     != null ? +r.humedad.toFixed(2)     : null,
        presion:     r.presion     != null ? +r.presion.toFixed(2)     : null,
        gas:         r.gas,
        altura:      r.altura      != null ? +r.altura.toFixed(1)      : null,
        iaq:         r.iaq         != null ? +r.iaq.toFixed(1)         : null,
        eco2:        r.eco2        != null ? +r.eco2.toFixed(1)        : null,
        voc:         r.voc         != null ? +r.voc.toFixed(3)         : null,
      })),
    [data]
  )

  const latest = data[data.length - 1] ?? null
  const prev   = data[data.length - 2] ?? null

  const getTrend = (key) => {
    if (!latest || !prev || !latest[key] || !prev[key]) return 0
    return ((latest[key] - prev[key]) / prev[key]) * 100
  }

  // Radar Data (Normalized 0-100 for current state)
  const radarData = useMemo(() => {
    if (!latest) return []
    return [
      { subject: 'Temp', value: Math.min(100, (latest.temperatura / 40) * 100), fullMark: 100 },
      { subject: 'Hum',  value: latest.humedad, fullMark: 100 },
      { subject: 'IAQ',  value: Math.min(100, (latest.iaq / 500) * 100), fullMark: 100 },
      { subject: 'eCO2', value: Math.min(100, (latest.eco2 / 2000) * 100), fullMark: 100 },
      { subject: 'VOC',  value: Math.min(100, (latest.voc / 10) * 100), fullMark: 100 },
    ]
  }, [latest])

  // Hourly Analysis
  const hourlyData = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => ({ hour: i, iaq: 0, count: 0 }))
    chartData.forEach((d) => {
      hours[d.hour].iaq += d.iaq || 0
      hours[d.hour].count += 1
    })
    return hours.map((h) => ({
      hour: `${h.hour}:00`,
      iaq: h.count > 0 ? +(h.iaq / h.count).toFixed(1) : null,
    }))
  }, [chartData])

  const qualityDist = useMemo(() => {
    const counts = {}
    data.forEach((r) => {
      const k = r.calidad_aire || 'Desconocida'
      counts[k] = (counts[k] || 0) + 1
    })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [data])

  const tickEvery = Math.max(1, Math.floor(chartData.length / 8))
  const xTicks    = chartData.filter((_, i) => i % tickEvery === 0).map((d) => d.time)
  const gn        = String(groupNum)

  if (!data.length) {
    return (
      <div className="no-data">
        {error
          ? <p className="error-msg">Error: {error}</p>
          : <p>No hay datos disponibles para el rango seleccionado.</p>}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="stats-grid">
        <StatCard label="Temperatura" value={latest?.temperatura?.toFixed(1)} unit="°C" accent="#f97316" icon={Icons.Temp} trend={getTrend('temperatura')} />
        <StatCard label="Humedad" value={latest?.humedad?.toFixed(1)} unit="%" accent="#38bdf8" icon={Icons.Hum} trend={getTrend('humedad')} />
        <StatCard label="Presión" value={latest?.presion?.toFixed(1)} unit="hPa" accent="#a78bfa" icon={Icons.Pres} trend={getTrend('presion')} />
        <StatCard label="IAQ" value={latest?.iaq?.toFixed(0)} unit="" accent={iaqColor(latest?.iaq)} sub={latest?.calidad_aire} icon={Icons.Iaq} trend={getTrend('iaq')} />
        <StatCard label="eCO₂" value={latest?.eco2?.toFixed(0)} unit="ppm" accent="#34d399" icon={Icons.Eco2} trend={getTrend('eco2')} />
        <StatCard label="VOC" value={latest?.voc?.toFixed(2)} unit="ppm" accent="#fb7185" icon={Icons.Voc} trend={getTrend('voc')} />
      </div>

      <div className="charts-grid">
        <ChartCard title="Snapshot: Perfil de Aire Actual" icon={Icons.Iaq}>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
              <PolarGrid stroke="#334155" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar name="Actual" dataKey="value" stroke={iaqColor(latest?.iaq)} fill={iaqColor(latest?.iaq)} fillOpacity={0.6} />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
          <p className="chart-note">Valores normalizados (0-100%) para comparación visual</p>
        </ChartCard>

        <ChartCard title="Análisis Horario: Promedio IAQ" icon={Icons.Iaq}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={hourlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 12 }}
                labelStyle={{ color: '#f1f5f9' }}
                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
              />
              <Bar dataKey="iaq" name="IAQ Promedio">
                {hourlyData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={iaqColor(entry.iaq)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <p className="chart-note">Tendencia de calidad según la hora del día</p>
        </ChartCard>

        <ChartCard title="Temperatura & Humedad" icon={Icons.Temp}>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={chartData} syncId={`group_${gn}_sync`}>
              <defs>
                <linearGradient id={`gT${gn}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#f97316" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
                <linearGradient id={`gH${gn}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#38bdf8" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="time" ticks={xTicks} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis yAxisId="t" domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} unit="°C" />
              <YAxis yAxisId="h" orientation="right" domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} unit="%" />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ paddingTop: 10 }} />
              <Area yAxisId="t" type="monotone" dataKey="temperatura" name="Temperatura" unit="°C" stroke="#f97316" fill={`url(#gT${gn})`} strokeWidth={3} dot={false} />
              <Area yAxisId="h" type="monotone" dataKey="humedad"     name="Humedad"     unit="%"  stroke="#38bdf8" fill={`url(#gH${gn})`} strokeWidth={3} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="IAQ Histórico" icon={Icons.Iaq}>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData} syncId={`group_${gn}_sync`}>
              <defs>
                <linearGradient id={`gIaq${gn}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#f87171" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="time" ticks={xTicks} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis domain={[0, 500]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip content={<ChartTooltip />} />
              {IAQ_ZONES.map((z) => (
                <ReferenceArea key={z.label} y1={z.y1} y2={z.y2} fill={z.fill} fillOpacity={0.08} />
              ))}
              <Area type="monotone" dataKey="iaq" name="IAQ" stroke="#f87171" fill={`url(#gIaq${gn})`} strokeWidth={3} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
          <IaqLegend />
        </ChartCard>

        <ChartCard title="eCO₂ & VOC" icon={Icons.Eco2}>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={chartData} syncId={`group_${gn}_sync`}>
              <defs>
                <linearGradient id={`gE${gn}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#34d399" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="time" ticks={xTicks} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis yAxisId="e" domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} unit=" ppm" />
              <YAxis yAxisId="v" orientation="right" domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} unit=" ppm" />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ paddingTop: 10 }} />
              <Area yAxisId="e" type="monotone" dataKey="eco2" name="eCO₂" unit=" ppm" stroke="#34d399" fill={`url(#gE${gn})`} strokeWidth={3} dot={false} />
              <Line yAxisId="v" type="monotone" dataKey="voc"  name="VOC"  unit=" ppm" stroke="#fb7185" strokeWidth={3} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Distribución Histórica" icon={Icons.Iaq}>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={qualityDist} cx="50%" cy="50%" innerRadius={70} outerRadius={100}
                paddingAngle={5} dataKey="value" nameKey="name"
                label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                {qualityDist.map((entry) => (
                  <Cell key={entry.name} fill={QUALITY_COLORS[entry.name] ?? '#64748b'} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: 12 }} />
              <Legend verticalAlign="bottom" height={36}/>
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  )
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard({ groups, loading, lastUpdate, onRefresh, dateFrom, dateTo, onDateChange }) {
  const [activeTab, setActiveTab] = useState('comparison')

  const totalRecords = useMemo(
    () => Object.values(groups).reduce((s, g) => s + g.data.length, 0),
    [groups]
  )

  const handlePreset = (type) => {
    const now = new Date()
    let from = new Date()
    
    if (type === 'hour') from.setHours(now.getHours() - 1)
    else if (type === 'today') from.setHours(0, 0, 0, 0)
    else if (type === 'yesterday') {
      from.setDate(now.getDate() - 1)
      from.setHours(0, 0, 0, 0)
      const to = new Date()
      to.setDate(now.getDate() - 1)
      to.setHours(23, 59, 59, 999)
      onDateChange({ from: from.toISOString().slice(0, 16), to: to.toISOString().slice(0, 16) })
      return
    }
    else {
      onDateChange({ from: '', to: '' })
      return
    }
    
    onDateChange({ from: from.toISOString().slice(0, 16), to: '' })
  }

  if (loading) {
    return (
      <div className="app">
        <div className="loading-screen">
          <div className="spinner" />
          <p>Sincronizando flujos de datos…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <h1 className="header-title">🌫️ IoT Air Quality Dashboard</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className="header-count">{totalRecords.toLocaleString()} registros procesados</span>
            <Icons.Live />
          </div>
        </div>

        <div className="date-section">
          <div className="date-presets">
            <button className="btn-preset" onClick={() => handlePreset('hour')}>Última Hora</button>
            <button className="btn-preset" onClick={() => handlePreset('today')}>Hoy</button>
            <button className="btn-preset" onClick={() => handlePreset('yesterday')}>Ayer</button>
            <button className="btn-preset" onClick={() => handlePreset('all')}>Todo</button>
          </div>
          
          <div className="date-filter">
            <div className="date-field">
              <label className="date-label">Desde</label>
              <input className="date-input" type="datetime-local" value={dateFrom} onChange={(e) => onDateChange({ from: e.target.value, to: dateTo })} />
            </div>
            <div className="date-field">
              <label className="date-label">Hasta</label>
              <input className="date-input" type="datetime-local" value={dateTo} onChange={(e) => onDateChange({ from: dateFrom, to: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="header-right">
          <div className="header-update">
            Refresco: {lastUpdate?.toLocaleTimeString('es-MX')}
          </div>
          <button className="btn-refresh" onClick={onRefresh}>↻ Sync</button>
        </div>
      </header>

      <nav className="tab-bar">
        <button
          className={`tab${activeTab === 'comparison' ? ' tab--active tab--comparison' : ''}`}
          onClick={() => setActiveTab('comparison')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
          Comparativa
        </button>

        {[1, 2, 3, 4].map((n) => {
          const isActive = activeTab === n
          const hasData  = groups[n]?.data.length > 0
          return (
            <button
              key={n}
              className={`tab${isActive ? ' tab--active' : ''}${!hasData ? ' tab--empty' : ''}`}
              style={isActive ? { borderBottom: `2px solid ${GROUP_COLORS[n]}` } : {}}
              onClick={() => setActiveTab(n)}
            >
              <span className="tab-dot" style={{ background: GROUP_COLORS[n] }} />
              Grupo {n}
              {hasData && <span className="tab-count">{groups[n].data.length}</span>}
            </button>
          )
        })}
      </nav>

      <main className="main">
        {activeTab === 'comparison' ? (
          <ComparisonView groups={groups} />
        ) : (
          <GroupDetailView groupNum={activeTab} groupData={groups[activeTab]} />
        )}
      </main>
    </div>
  )
}
