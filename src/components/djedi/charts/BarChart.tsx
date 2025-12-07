import React from 'react';

interface BarChartProps {
  data: { label: string; value: number; color?: string }[];
  height?: number;
  showLabels?: boolean;
  horizontal?: boolean;
}

const BarChart: React.FC<BarChartProps> = ({ data, height = 200, showLabels = true, horizontal = false }) => {
  const maxValue = Math.max(...data.map(d => d.value), 1);
  
  if (horizontal) {
    return (
      <div className="space-y-3">
        {data.map((item, i) => (
          <div key={i} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-gray-400 truncate max-w-[60%]">{item.label}</span>
              <span className="text-white font-medium">{item.value}</span>
            </div>
            <div className="h-3 bg-[#1a1f35] rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-500"
                style={{ 
                  width: `${(item.value / maxValue) * 100}%`,
                  background: item.color || 'linear-gradient(90deg, #D4AF37, #F5D76E)'
                }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full" style={{ height }}>
      <div className="flex items-end justify-between h-full gap-1">
        {data.map((item, i) => (
          <div key={i} className="flex-1 flex flex-col items-center h-full">
            <div className="flex-1 w-full flex items-end justify-center">
              <div 
                className="w-full max-w-8 rounded-t transition-all duration-500 hover:opacity-80"
                style={{ 
                  height: `${(item.value / maxValue) * 100}%`,
                  minHeight: item.value > 0 ? '4px' : '0',
                  background: item.color || 'linear-gradient(180deg, #D4AF37, #8B7355)'
                }}
                title={`${item.label}: ${item.value}`}
              />
            </div>
            {showLabels && (
              <span className="text-[9px] text-gray-500 mt-1 truncate w-full text-center">
                {item.label}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default BarChart;
