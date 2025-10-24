import { Heap } from 'heap-js';
import { SearchItem } from '../types';

export function kWayMerge(groupedResults: Record<string, SearchItem[]>): SearchItem[] {
  type HeapNode = { score: number; groupIdx: number; itemIdx: number; item: SearchItem };
  const cmp = (a: HeapNode, b: HeapNode) => {
    if (a.score !== b.score) return b.score - a.score;
    if (a.groupIdx !== b.groupIdx) return a.groupIdx - b.groupIdx;
    return a.itemIdx - b.itemIdx;
  };

  const heap = new Heap<HeapNode>(cmp);
  const groups = Object.values(groupedResults) as SearchItem[][];
  for (let i = 0; i < groups.length; i++) {
    const arr = groups[i];
    if (arr && arr.length > 0) {
      heap.push({ score: arr[0].score ?? Number.NEGATIVE_INFINITY, groupIdx: i, itemIdx: 0, item: arr[0] });
    }
  }

  const merged: SearchItem[] = [];
  while (heap.size() > 0) {
    const top = heap.pop()!;
    merged.push(top.item);
    const nextIdx = top.itemIdx + 1;
    const group = groups[top.groupIdx];
    if (nextIdx < group.length) {
      heap.push({ score: group[nextIdx].score ?? Number.NEGATIVE_INFINITY, groupIdx: top.groupIdx, itemIdx: nextIdx, item: group[nextIdx] });
    }
  }

  return merged;
}
