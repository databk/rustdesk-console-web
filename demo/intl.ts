import en from '../src/locales/en-US/pages/dashboard';
import zh from '../src/locales/zh-CN/pages/dashboard';
export const chinese = (
  new URLSearchParams(location.search).get('lang') || navigator.language
).startsWith('zh');
export const text = (cn: string, english: string) => (chinese ? cn : english);
const messages: Record<string, string> = chinese ? zh : en;
type Message = { id: string; defaultMessage?: string };
export function FormattedMessage({ id, defaultMessage }: Message) {
  return messages[id] ?? defaultMessage ?? id;
}
const intl = { formatMessage: FormattedMessage };
export const useIntl = () => intl;
