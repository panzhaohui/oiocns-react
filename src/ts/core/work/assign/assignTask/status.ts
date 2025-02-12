export type taskStatus =
  | 'empty'
  | 'received'
  | 'submitted'
  | 'finished'
  | 'rejected'
  | 'changed';

const antdColorMap: Dictionary<string> = {
  processing: '#4984e4',
  success: '#389e0d',
  error: '#f76c6f',
  info: '',
  warning: '#d46b08',
};

export interface taskStatusInfo {
  status: taskAllStatus;
  label: string;
  color: string;
}

export type taskAllStatus = taskStatus | 'total';

export const statusList: taskStatusInfo[] = [
  { status: 'empty', label: '未接收', color: '' },
  { status: 'received', label: '已接收', color: 'processing' },
  { status: 'submitted', label: '已上报', color: 'warning' },
  { status: 'finished', label: '已完结', color: 'success' },
  { status: 'rejected', label: '已退回', color: 'error' },
  { status: 'changed', label: '已变更', color: 'warning' },
];

export const statusMap: Record<taskStatus, taskStatusInfo> = statusList.reduce((a, v) => {
  a[v.status] = v;
  return a;
}, {} as Record<taskAllStatus, taskStatusInfo>);

export function getColorName(color: string | undefined) {
  return antdColorMap[color || ''] || color;
}

export type TaskTreeSummary = {
  [P in taskAllStatus]: number;
};

export function getEmptySummary(): TaskTreeSummary {
  return {
    total: 0,
    empty: 0,
    received: 0,
    submitted: 0,
    finished: 0,
    rejected: 0,
    changed: 0,
  };
}
