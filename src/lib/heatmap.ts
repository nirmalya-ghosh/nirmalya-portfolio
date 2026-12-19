export interface HeatmapDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function activitySummary(days: HeatmapDay[]) {
  const months = new Map<string, number>();
  let longest=0, current=0, previous=0;
  for (const {date,count} of days) {
    const month=date.slice(0,7);
    months.set(month,(months.get(month) ?? 0)+count);
    const time=Date.parse(date);
    current=count ? (time-previous===86400000 ? current+1 : 1) : 0;
    longest=Math.max(longest,current);
    previous=time;
  }
  return {current,longest,months:Array.from(months).slice(-6)};
}
