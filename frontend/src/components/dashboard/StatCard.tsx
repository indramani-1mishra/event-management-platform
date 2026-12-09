import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  accentClass?: string;
  topBarClass?: string;
  hint?: string;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  accentClass = 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white',
  topBarClass = 'from-indigo-500 via-violet-500 to-indigo-400',
  hint,
}: StatCardProps) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
    >
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${topBarClass}`} />
      <div className="flex items-start justify-between gap-3 pt-1">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            {value.toLocaleString()}
          </p>
          {hint && <p className="mt-1.5 text-xs font-medium text-slate-500">{hint}</p>}
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm transition duration-200 group-hover:scale-105 ${accentClass}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </motion.div>
  );
}
