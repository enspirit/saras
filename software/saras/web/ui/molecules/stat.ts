// A key figure: its label, the figure, and a line of what it counts. A row of them is `Stats`.
import { h } from '../dom.ts';

export interface StatOptions {
  label: string;
  value: number | string;
  detail?: string;
}

export const Stat = ({ label, value, detail }: StatOptions): HTMLDivElement =>
  h('div', { class: 'stat' }, h('span', { class: 'stat__label' }, label), h('span', { class: 'stat__value' }, String(value)), detail && h('span', { class: 'stat__detail' }, detail));

export const Stats = (stats: StatOptions[]): HTMLDivElement => h('div', { class: 'stats' }, stats.map(Stat));
