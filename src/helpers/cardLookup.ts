import { Board, Item } from 'src/components/types';
import { t } from 'src/lang/helpers';

export interface CardLookup {
  item: Item;
  isArchived: boolean;
  laneId?: string;
  laneTitle: string;
  archiveIndex?: number;
}

function matchesCard(item: Item, cardKey: string) {
  return item.data.blockId === cardKey || item.id === cardKey;
}

/**
 * 按稳定标识(优先 blockId,回退 item.id)在当前看板状态中查找卡片。
 * 先查各列,再查归档区,因此卡片在弹窗打开期间被移动/归档也能找到。
 */
export function resolveCardLookup(board: Board, cardKey: string): CardLookup | null {
  if (!board?.children || !cardKey) return null;

  for (const lane of board.children) {
    const item = lane.children.find((child) => matchesCard(child, cardKey));

    if (item) {
      return {
        item,
        isArchived: false,
        laneId: lane.id,
        laneTitle: lane.data.title,
      };
    }
  }

  const archiveIndex = board.data.archive.findIndex((child) => matchesCard(child, cardKey));

  if (archiveIndex >= 0) {
    return {
      item: board.data.archive[archiveIndex],
      isArchived: true,
      laneTitle: t('Archive'),
      archiveIndex,
    };
  }

  return null;
}
