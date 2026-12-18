
import PageHeader, { PAGE_SHELL } from '../../../components/ui/PageHeader';
import SegmentedTabs, { SegmentedTab } from '../../../components/ui/SegmentedTabs';
import Button from '../../../components/ui/Button';
import React, { useState } from 'react';
import { 
  TrendingUp, TrendingDown, Wallet, Users, Layers, 
  Download, Calendar, BarChart3, PieChart, ArrowUpRight 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell 
} from 'recharts';
import { DateRangeType, ReportMetrics, ChartDataPoint, TopItem, ServiceBreakdown } from '../../../utils/reportUtils';

import { cssColor, CHART_AXIS_TICK, CHART_TOOLTIP_STYLE } from '../../../theme/tokens';
interface ReportsMobileProps {
  metrics: ReportMetrics;
  trendData: ChartDataPoint[];
  topServices: TopItem[];
  topClients: TopItem[];
  breakdown: ServiceBreakdown[];
  range: DateRangeType;
  setRange: (r: DateRangeType) => void;
  onExport: () => void;
  currency: string;
}

const RANGE_TABS: SegmentedTab<DateRangeType>[] = [
  { id: 'current_month', label: 'Este Mes' },
  { id: 'last_month', label: 'Mes Pasado' },
  { id: 'year', label: 'Año' },
  { id: 'all', label: 'Histórico' },
];

const ReportsMobile: React.FC<ReportsMobileProps> = ({
  metrics, trendData, topServices, topClients, breakdown,
  range, setRange, onExport, currency
}) => {
  const [chartTab, setChartTab] = useState<'finance' | 'volume'>('finance');

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  const formatMoney = (val: number) => val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

  return (
    <div className={PAGE_SHELL}>
       <PageHeader
          title="Reportes"
          subtitle="Resumen de rendimiento"
          actions={
             <Button iconOnly size="sm" variant="secondary" aria-label="Descargar reporte" onClick={onExport}>
                <Download size={18} />
             </Button>
          }
       />

       <SegmentedTabs
          variant="chips"
          ariaLabel="Rango de fechas"
          tabs={RANGE_TABS}
          value={range}
          onChange={setRange}
       />

       <motion.div 
         variants={containerVariants}
         initial="hidden"
         animate="visible"
         className="mt-4 space-y-6"
       >
          
          {/* 2. KPI CARDS (Swipeable Look) */}
          <div className="grid grid-cols-2 gap-3">
             <motion.div variants={itemVariants} className="bg-surface-1 border border-border-subtle rounded-xl p-4 relative overflow-hidden">
                <div className="flex items-center gap-2 mb-2 text-status-success-soft">
                   <Wallet size={16} />
                   <span className="text-tiny font-semibold uppercase tracking-wider">Ganancia Neta</span>
                </div>
                <p className="text-2xl font-bold text-text-primary tracking-tight">{currency}{formatMoney(metrics.totalProfit)}</p>
                <div className="flex items-center gap-1 mt-1">
                   <span className={`text-tiny font-semibold ${metrics.profitGrowth >= 0 ? 'text-status-success-soft' : 'text-status-danger-soft'}`}>
                      {metrics.profitGrowth >= 0 ? '+' : ''}{metrics.profitGrowth.toFixed(1)}%
                   </span>
                   <span className="text-tiny text-text-faint">vs periodo ant.</span>
                </div>
             </motion.div>

             <motion.div variants={itemVariants} className="bg-surface-1 border border-border-subtle rounded-xl p-4 relative overflow-hidden">
                <div className="flex items-center gap-2 mb-2 text-brand-primary">
                   <TrendingUp size={16} />
                   <span className="text-tiny font-semibold uppercase tracking-wider">Ventas</span>
                </div>
                <p className="text-2xl font-bold text-text-primary tracking-tight">{currency}{formatMoney(metrics.totalSales)}</p>
                <div className="flex items-center gap-1 mt-1">
                   <span className={`text-tiny font-semibold ${metrics.salesGrowth >= 0 ? 'text-status-success-soft' : 'text-status-danger-soft'}`}>
                      {metrics.salesGrowth >= 0 ? '+' : ''}{metrics.salesGrowth.toFixed(1)}%
                   </span>
                   <span className="text-tiny text-text-faint">crecimiento</span>
                </div>
             </motion.div>
          </div>

          {/* 3. CHART SECTION */}
          <motion.div variants={itemVariants} className="bg-surface-1 border border-border-subtle rounded-xl p-5 shadow-lg">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
                   <BarChart3 size={16} className="text-text-muted" /> Rendimiento
                </h3>
                <div className="flex bg-surface-sunken p-1 rounded-sm">
                   <button onClick={() => setChartTab('finance')} className={`px-3 py-1 rounded-sm text-tiny font-semibold transition-all ${chartTab === 'finance' ? 'bg-surface-4 text-text-primary' : 'text-text-disabled'}`}>$$$</button>
                   <button onClick={() => setChartTab('volume')} className={`px-3 py-1 rounded-sm text-tiny font-semibold transition-all ${chartTab === 'volume' ? 'bg-surface-4 text-text-primary' : 'text-text-disabled'}`}>Vol</button>
                </div>
             </div>

             <div className="h-[220px] w-full relative">
                <ResponsiveContainer width="99%" height="100%">
                   {chartTab === 'finance' ? (
                      <AreaChart data={trendData}>
                         <defs>
                            <linearGradient id="gradIncM" x1="0" y1="0" x2="0" y2="1">
                               <stop offset="5%" stopColor={cssColor('status-success')} stopOpacity={0.3}/>
                               <stop offset="95%" stopColor={cssColor('status-success')} stopOpacity={0}/>
                            </linearGradient>
                         </defs>
                         <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.06)" vertical={false} />
                         <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{...CHART_AXIS_TICK, fontSize: 10}} dy={10} />
                         <Tooltip contentStyle={{ ...CHART_TOOLTIP_STYLE, borderRadius: '12px', fontSize: '11px' }} />
                         <Area type="monotone" dataKey="income" stroke={cssColor('status-success')} strokeWidth={3} fill="url(#gradIncM)" />
                      </AreaChart>
                   ) : (
                      <BarChart data={trendData}>
                         <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--fg-rgb) / 0.06)" vertical={false} />
                         <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{...CHART_AXIS_TICK, fontSize: 10}} dy={10} />
                         <Tooltip cursor={{fill: 'rgb(var(--fg-rgb) / 0.06)'}} contentStyle={{ backgroundColor: 'rgb(var(--surface-2))', borderColor: 'rgb(var(--fg-rgb) / 0.1)', borderRadius: '12px', fontSize: '11px' }} />
                         <Bar dataKey="salesCount" radius={[4, 4, 0, 0]}>
                            {trendData.map((entry, index) => (
                               <Cell key={`cell-${index}`} fill={(entry.salesCount || 0) > 5 ? cssColor('accent-violet') : cssColor('accent-indigo')} />
                            ))}
                         </Bar>
                      </BarChart>
                   )}
                </ResponsiveContainer>
             </div>
          </motion.div>

          {/* 4. TOP SERVICES LIST */}
          <motion.div variants={itemVariants}>
             <h3 className="text-tiny font-black text-text-faint uppercase tracking-eyebrow mb-3 px-2">Top Servicios</h3>
             <div className="space-y-2">
                {topServices.map((item, idx) => (
                   <div key={item.id} className="bg-surface-3 border border-hairline rounded-xl p-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary text-tiny font-semibold border border-brand-primary/20">
                            #{idx + 1}
                         </div>
                         <span className="text-sm font-bold text-text-primary">{item.name}</span>
                      </div>
                      <div className="flex flex-col items-end">
                         <span className="text-sm font-bold text-text-primary">{item.value}</span>
                         <span className="text-tiny text-text-disabled">ventas</span>
                      </div>
                   </div>
                ))}
             </div>
          </motion.div>

          {/* 5. TOP CLIENTS LIST */}
          <motion.div variants={itemVariants}>
             <h3 className="text-tiny font-black text-text-faint uppercase tracking-eyebrow mb-3 px-2">Mejores Clientes</h3>
             <div className="space-y-2">
                {topClients.map((item, idx) => (
                   <div key={item.id} className="bg-surface-3 border border-hairline rounded-xl p-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 rounded-full bg-status-success/10 flex items-center justify-center text-status-success-soft text-tiny font-semibold border border-status-success/20">
                            <Users size={14} />
                         </div>
                         <span className="text-sm font-bold text-text-primary">{item.name}</span>
                      </div>
                      <div className="flex flex-col items-end">
                         <span className="text-sm font-bold text-text-primary">{currency}{formatMoney(item.value)}</span>
                         <span className="text-tiny text-text-disabled">invertido</span>
                      </div>
                   </div>
                ))}
             </div>
          </motion.div>

       </motion.div>
    </div>
  );
};

export default ReportsMobile;
