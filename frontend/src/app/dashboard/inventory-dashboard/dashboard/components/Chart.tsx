'use client';

import { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Loader2 } from 'lucide-react';
import { orderService } from '@/app/dashboard/(sales-management)/sales/services/orderService';

interface MonthData {
  month: string;
  value: number;
}

type ChannelType = 'eBay' | 'Amazon' | 'Website' | 'In-Store';

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: MonthData;
  }>;
}

interface ChannelSeries {
  source: string;
  label: ChannelType;
  sparkline: number[];
  revenue: number;
}

const CHANNEL_ORDER: ChannelType[] = ['eBay', 'Amazon', 'Website', 'In-Store'];

const DAY_LABELS = ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'D-1', 'Today'];

export default function SalesByChannelChart() {
  const [selectedChannel, setSelectedChannel] = useState<ChannelType>('eBay');
  const [channels, setChannels] = useState<ChannelSeries[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(false);
        const summary = await orderService.getSummary();
        if (cancelled) return;
        const mapped: ChannelSeries[] = (summary?.channelPerformance || []).map(
          (c: any) => ({
            source: c.source,
            label:
              c.label === 'eBay' || c.source === 'ebay'
                ? 'eBay'
                : c.label === 'Amazon' || c.source === 'amazon'
                  ? 'Amazon'
                  : c.label === 'Website' || c.source === 'website'
                    ? 'Website'
                    : 'In-Store',
            sparkline: Array.isArray(c.sparkline) ? c.sparkline : [],
            revenue: Number(c.revenue || 0),
          }),
        );
        setChannels(mapped);
        if (mapped.length) {
          const first = CHANNEL_ORDER.find((label) =>
            mapped.some((m) => m.label === label),
          );
          if (first) setSelectedChannel(first);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setChannels([]);
          setError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const current = useMemo(
    () => channels.find((c) => c.label === selectedChannel),
    [channels, selectedChannel],
  );

  const displayData: MonthData[] = useMemo(() => {
    const spark = current?.sparkline || [];
    if (!spark.length) return [];
    return spark.map((value, i) => ({
      month: DAY_LABELS[i] || `D${i}`,
      value: Number(value) || 0,
    }));
  }, [current]);

  const CustomTooltip = ({ active, payload }: TooltipProps) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-chart-tooltip border-chart-tooltip px-3 py-2 rounded-lg shadow-lg border">
          <p className="text-sm font-semibold text-fg">
            £{Number(payload[0].value).toLocaleString('en-GB', {
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
      );
    }
    return null;
  };

  const formatYAxis = (value: number) => {
    if (value >= 1000) return `${(value / 1000).toFixed(0)}k`;
    return value.toString();
  };

  return (
    <div className="w-full bg-card border-border rounded-2xl border p-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-lg font-semibold text-fg mb-1">
            Sales by Channel
          </h3>
          <p className="text-sm text-muted">
            Last 7 days from sales management
          </p>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-thin bg-secondary rounded-lg p-1">
          {CHANNEL_ORDER.map((channel) => (
            <button
              key={channel}
              type="button"
              onClick={() => setSelectedChannel(channel)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                selectedChannel === channel
                  ? 'bg-primary text-primary-fg'
                  : 'bg-card text-muted hover:bg-accent'
              }`}
            >
              {channel}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-4 h-[280px]">
        {loading ? (
          <div className="flex h-full items-center justify-center text-muted">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : error || !displayData.length ? (
          <div className="flex h-full items-center justify-center text-sm text-muted">
            No sales channel data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={displayData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              <YAxis tickFormatter={formatYAxis} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                {displayData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={index === displayData.length - 1 ? '#7C3AED' : '#C4B5FD'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {current ? (
        <p className="mt-3 text-xs text-muted">
          {selectedChannel} revenue (7d): £
          {Number(current.revenue || 0).toLocaleString('en-GB', {
            maximumFractionDigits: 0,
          })}
        </p>
      ) : null}
    </div>
  );
}
