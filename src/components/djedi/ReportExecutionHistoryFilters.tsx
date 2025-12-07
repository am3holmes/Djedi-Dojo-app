import React from 'react';
import { Search, Calendar, Filter, X } from 'lucide-react';
import { ExecutionHistoryFilters } from '@/services/reportExecutionHistoryService';

interface Props {
  filters: ExecutionHistoryFilters;
  onFiltersChange: (filters: ExecutionHistoryFilters) => void;
  onClearFilters: () => void;
}

const ReportExecutionHistoryFilters: React.FC<Props> = ({ filters, onFiltersChange, onClearFilters }) => {
  const hasActiveFilters = filters.startDate || filters.endDate || filters.reportName || (filters.status && filters.status !== 'all');

  return (
    <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[#D4AF37]">
          <Filter size={16} />
          <span className="text-sm font-medium">Filters</span>
        </div>
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors"
          >
            <X size={14} />
            Clear All
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Report Name Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Search report name..."
            value={filters.reportName || ''}
            onChange={(e) => onFiltersChange({ ...filters, reportName: e.target.value })}
            className="w-full pl-9 pr-3 py-2 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
          />
        </div>

        {/* Start Date */}
        <div className="relative">
          <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="date"
            value={filters.startDate || ''}
            onChange={(e) => onFiltersChange({ ...filters, startDate: e.target.value })}
            className="w-full pl-9 pr-3 py-2 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-lg text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
          />
        </div>

        {/* End Date */}
        <div className="relative">
          <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="date"
            value={filters.endDate || ''}
            onChange={(e) => onFiltersChange({ ...filters, endDate: e.target.value })}
            className="w-full pl-9 pr-3 py-2 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-lg text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
          />
        </div>

        {/* Status Filter */}
        <select
          value={filters.status || 'all'}
          onChange={(e) => onFiltersChange({ ...filters, status: e.target.value as 'success' | 'failed' | 'all' })}
          className="w-full px-3 py-2 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-lg text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
        >
          <option value="all">All Statuses</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
        </select>
      </div>
    </div>
  );
};

export default ReportExecutionHistoryFilters;
