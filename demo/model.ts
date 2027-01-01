const t = (zh: string, en: string) =>
  (
    globalThis.localStorage?.getItem('umi_locale') ?? navigator.language
  ).startsWith('zh')
    ? zh
    : en;
export const groups = [
  t('研发部', 'Engineering'),
  t('客户支持', 'Support'),
  t('财务部', 'Finance'),
  t('设计部', 'Design'),
];
export type Member = { id: number; name: string; group: number; role: number };
export type Device = {
  id: number;
  name: string;
  group: number;
  online: boolean;
  os: string;
};
export type Role = { name: string; all: boolean; connect: boolean };
export const initialRoles: Role[] = [
  { name: t('系统管理员', 'Administrator'), all: true, connect: true },
  { name: t('支持专员', 'Technician'), all: false, connect: true },
  { name: t('只读成员', 'Viewer'), all: false, connect: false },
];
export const initialMembers: Member[] = [
  'Alex Chen',
  'Taylor Lin',
  'Jamie Wu',
  'Riley Li',
  'Casey Zhang',
  'Jordan Lee',
  'Avery Xu',
  'Sky Wang',
  'Kai Luo',
  'Robin Yu',
  'Lin Zhao',
  'Quinn Hu',
].map((name, i) => ({
  name,
  id: i + 1,
  group: i % 4,
  role: i === 0 ? 0 : 1 + (i % 2),
}));
export const initialDevices: Device[] = Array.from({ length: 36 }, (_, i) => ({
  id: 731100100 + i * 317,
  name:
    ['DEV', 'SUPPORT', 'FIN', 'DESIGN'][i % 4] +
    '-' +
    ['PC', 'MAC', 'LAPTOP', 'PC', 'SERVER'][i % 5] +
    '-' +
    String(i + 1).padStart(2, '0'),
  group: i % 4,
  online: i % 7 !== 6,
  os: ['Windows 11', 'macOS', 'Windows 11', 'Windows 10', 'Ubuntu'][i % 5],
}));
export function trend(range: string, today: number): API.DashboardTrends {
  const total = Number.parseInt(range, 10);
  const rows = Array.from({ length: total }, (_, i) => {
    const offset = total - 1 - i;
    const date = new Date(Date.now() - offset * 86400000)
      .toISOString()
      .slice(0, 10);
    return {
      date,
      count:
        offset === 0
          ? today
          : Math.round(
              75 + 38 * Math.cos(offset * 0.7) + 13 * Math.sin(offset * 3),
            ),
    };
  });
  return {
    connectionTrend: rows,
    newUserTrend: rows.map(({ date }, i) => ({ date, newUsers: i % 3 })),
    alarmTrend: rows.map(({ date }, i) => ({
      date,
      count: i % 5 === 0 ? 1 : 0,
    })),
  };
}
