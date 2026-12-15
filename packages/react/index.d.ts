import * as React from 'react';
export function VxProvider(p: { theme?: string; dark?: boolean; children?: React.ReactNode }): React.ReactElement;
export function useVxEvent<T = any>(ref: React.RefObject<HTMLElement>, name: string, handler: (e: CustomEvent<T>) => void): void;
export function useToast(): (message: string, type?: 'success' | 'danger' | 'warning' | 'info' | '') => void;
export interface ChartSeries { name?: string; values: number[]; color?: string }
export function VxChart(p: { type?: 'line' | 'area' | 'bar' | 'hbar' | 'stacked' | 'pie' | 'donut' | 'spark' | 'gauge' | 'heat'; labels?: string[]; series?: ChartSeries[]; values?: number[]; value?: number; max?: number; title?: string; height?: number; prefix?: string; suffix?: string; legend?: boolean; center?: string; className?: string; style?: React.CSSProperties }): React.ReactElement;
export function VxQr(p: { value: string; size?: number; ecc?: 'L' | 'M' | 'Q' | 'H'; fg?: string; bg?: string; className?: string; label?: string }): React.ReactElement;
export function VxDrawer(p: React.DialogHTMLAttributes<HTMLDialogElement> & { open: boolean; onClose?: () => void; side?: 'left' | 'right' | 'top' | 'bottom' }): React.ReactElement;
export function VxOtp(p: { length?: number; name?: string; onComplete?: (code: string) => void; onChange?: (code: string) => void; className?: string }): React.ReactElement;
export function VxRating(p: { value?: number; max?: number; readOnly?: boolean; name?: string; onChange?: (value: number) => void; className?: string }): React.ReactElement;
export function VxForm(p: React.FormHTMLAttributes<HTMLFormElement> & { autosave?: string }): React.ReactElement;
export function showServerErrors(form: HTMLFormElement, errors: Record<string, string[] | string>): void;
