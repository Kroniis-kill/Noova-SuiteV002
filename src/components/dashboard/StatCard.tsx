import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownRight, LucideIcon } from 'lucide-react';
import { cardClass } from '../ui/Card';


interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
  color?: string;
  subValue?: string;
  className?: string; // Added prop to pass className
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, trend, trendUp, color = 'primary', subValue, className }) => {
  
  const getColorClasses = () => {
    switch (color) {
      case 'primary': return 'from-brand-primary to-brand-accent text-on-brand';
      case 'emerald': return 'from-status-success to-accent-teal text-on-brand';
      case 'amber': return 'from-status-expiring-soft to-status-warning text-on-brand';
      case 'red': return 'from-status-danger to-accent-rose text-on-brand';
      case 'blue': return 'from-status-info to-accent-cyan text-on-brand';
      default: return 'from-status-neutral/60 to-status-neutral/40 text-text-primary';
    }
  };

  return (
    <motion.div 
      {...({
        whileHover: { scale: 1.02 },
        transition: { type: "spring", stiffness: 300, damping: 20 }
      } as any)}
      className={cardClass({ variant: 'elevated', pad: 'md', radius: 'xl', className: `relative flex flex-col justify-between ${className ?? ''}` })}
    >
      <div className="flex justify-between items-start mb-3 relative z-10">
        <div className={`p-2.5 rounded-2xl bg-gradient-to-br ${getColorClasses()} shadow-lg`}>
          <Icon size={20} className="text-text-primary" />
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-tiny font-semibold px-2 py-1 rounded-full border ${trendUp ? 'bg-status-success/10 text-status-success border-status-success/20' : 'bg-status-danger/10 text-status-danger border-status-danger/20'}`}>
            {trendUp ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
            {trend}
          </div>
        )}
      </div>
      
      <div className="relative z-10">
        <h4 className="text-text-primary/50 text-caption font-semibold uppercase tracking-wider mb-1">{title}</h4>
        <div className="text-2xl md:text-3xl font-bold text-text-primary tracking-tight drop-shadow-sm">{value}</div>
        {subValue && (
          <p className="text-caption text-text-primary/40 mt-1 font-medium">{subValue}</p>
        )}
      </div>

      {/* Background decoration */}
    </motion.div>
  );
};

export default StatCard;