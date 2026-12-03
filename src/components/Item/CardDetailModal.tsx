import classcat from 'classcat';
import { EditorView } from '@codemirror/view';
import { App, Keymap, Modal, moment } from 'obsidian';
import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState, render } from 'preact/compat';
import { KanbanView } from 'src/KanbanView';
import { StateManager } from 'src/StateManager';
import { BoardModifiers } from 'src/helpers/boardModifiers';
import { resolveCardLookup } from 'src/helpers/cardLookup';
import {
  getArchivedCardSource,
  getCardCompletedTime,
  getCardCreatedTime,
  getCardFlowHistory,
  getCompletedCardSource,
  PersistedFlowRecord,
} from 'src/helpers/cardSettings';
import { getDataviewPlugin, getTaskStatusDone, lableToName, taskFields } from 'src/parsers/helpers/inlineMetadata';
import { t } from 'src/lang/helpers';

import { MarkdownEditor } from '../Editor/MarkdownEditor';
import { BasicMarkdownRenderer } from '../MarkdownRenderer/MarkdownRenderer';
import { KanbanContext } from '../context';
import { c, parseMetadataWithOptions } from '../helpers';
import { Board, DataKey, EditingState, PageData } from '../types';
import { Tags } from './ItemContent';
import { MetadataValue } from './MetadataTable';

interface DataviewParser {
  api?: {
    parse?: (value: string) => unknown;
  };
}

type DetailVariant = 'done' | 'incomplete' | 'lane' | 'archive' | 'flow' | 'back';

type DetailMetadataValue = Omit<PageData, 'value'> & {
  value: unknown;
  variant?: DetailVariant;
};

function parseDataviewValue(value: string) {
  const dataview = getDataviewPlugin() as DataviewParser | null;
  return dataview?.api?.parse?.(value) ?? value;
}

function getLaneTitle(board: Board, laneId?: string) {
  if (!laneId) return '—';
  const lane = board.children.find((child) => child.id === laneId);
  return lane?.data.title || t('Unable to find');
}

function CardDetailMarkdown({
  view,
  stateManager,
  markdown,
}: {
  view: KanbanView;
  stateManager: StateManager;
  markdown: string;
}) {
  const hostRef = useRef<HTMLDivElement>();
  const rendererRef = useRef<BasicMarkdownRenderer>();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new BasicMarkdownRenderer(view, markdown);
    renderer.wrapperEl = host;
    view.addChild(renderer);
    host.empty();
    host.appendChild(renderer.containerEl);
    rendererRef.current = renderer;

    return () => {
      view.removeChild(renderer);
      host.empty();
      rendererRef.current = null;
    };
  }, [view]);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (renderer && renderer.markdown !== markdown) {
      renderer.set(markdown);
    }
  }, [markdown]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const onClick = (evt: MouseEvent) => {
      const target = evt.target as HTMLElement;
      const link = target.closest<HTMLAnchorElement>('a.internal-link, a.external-link, a.tag');
      if (!link) return;

      evt.preventDefault();
      evt.stopPropagation();

      const href = link.getAttribute('data-href') || link.getAttribute('href');
      if (!href) return;

      if (link.hasClass('tag')) {
        const tag = link.textContent?.trim();
        if (!tag) return;

        if (stateManager.getSetting('tag-action') === 'kanban') {
          view.emitter.emit('hotkey', { commandId: 'editor:open-search', data: tag });
          return;
        }

        const searchPlugin = (
          view.app as App & {
            internalPlugins?: {
              getPluginById: (id: string) => { instance: { openGlobalSearch: (q: string) => void } } | null;
            };
          }
        ).internalPlugins?.getPluginById('global-search');
        searchPlugin?.instance.openGlobalSearch(`tag:${tag}`);
        return;
      }

      if (link.hasClass('internal-link')) {
        void view.app.workspace.openLinkText(href, view.file.path, Keymap.isModEvent(evt));
        return;
      }

      window.open(href, '_blank');
    };

    host.addEventListener('click', onClick);
    return () => host.removeEventListener('click', onClick);
  }, [view, stateManager]);

  return (
    <div
      ref={hostRef}
      className={classcat([c('card-detail-markdown'), c('markdown-preview-wrapper')])}
    />
  );
}

function buildDetailMetadata(
  board: Board,
  lookup: ReturnType<typeof resolveCardLookup>,
  stateManager: StateManager
) {
  if (!lookup) return { metadata: null, order: [] as string[] };

  const { item, isArchived, laneTitle } = lookup;
  const settings = board.data.settings;
  const metadata: { [key: string]: PageData } = {};
  const order: string[] = [];

  const push = (key: string, data: DetailMetadataValue) => {
    // PageDataValue 不包含 moment,但 MetadataValue 在运行时支持 moment
    metadata[key] = data as unknown as PageData;
    order.push(key);
  };

  const isComplete = item.data.checked && item.data.checkChar === getTaskStatusDone();
  push('card-status', {
    metadataKey: 'card-status',
    label: t('Status'),
    shouldHideLabel: false,
    containsMarkdown: false,
    value: isComplete ? t('Done') : t('Not completed'),
    variant: isComplete ? 'done' : 'incomplete',
  });

  push('card-lane', {
    metadataKey: 'card-lane',
    label: t('Lane'),
    shouldHideLabel: false,
    containsMarkdown: false,
    value: isArchived ? t('Archive') : laneTitle,
    variant: isArchived ? 'archive' : 'lane',
  });

  const { date, time, tags, inlineMetadata, fileMetadata, fileMetadataOrder } = item.data.metadata;

  if (date) {
    push('card-date', {
      metadataKey: 'card-date',
      label: t('Date'),
      shouldHideLabel: false,
      containsMarkdown: false,
      value: date,
      format: stateManager.getSetting('date-display-format'),
    });
  }

  if (time) {
    push('card-time', {
      metadataKey: 'card-time',
      label: t('Time'),
      shouldHideLabel: false,
      containsMarkdown: false,
      value: time,
      format: stateManager.getSetting('time-format'),
    });
  }

  const createdAt = getCardCreatedTime(settings, item.data.blockId);
  if (createdAt) {
    push('card-created-time', {
      metadataKey: 'card-created-time',
      label: t('Created'),
      shouldHideLabel: false,
      containsMarkdown: false,
      value: moment(createdAt),
      format: stateManager.getSetting('card-created-time-format'),
    });
  }

  const completedAt = getCardCompletedTime(settings, item.data.blockId);
  if (completedAt) {
    push('card-completed-time', {
      metadataKey: 'card-completed-time',
      label: t('Completed'),
      shouldHideLabel: false,
      containsMarkdown: false,
      value: moment(completedAt),
      format: stateManager.getSetting('card-completed-time-format'),
    });
  }

  const flowHistory = getCardFlowHistory(settings, item.data.blockId);
  const lastFlow = flowHistory[flowHistory.length - 1];
  if (lastFlow) {
    push('card-flow-time', {
      metadataKey: 'card-flow-time',
      label: lastFlow.back ? t('Back time') : t('Flow time'),
      shouldHideLabel: false,
      containsMarkdown: false,
      value: moment(lastFlow.at),
      format: stateManager.getSetting('card-completed-time-format'),
    });
  }

  const completedSource = getCompletedCardSource(settings, item.data.blockId);
  if (completedSource?.sourceLaneId) {
    push('card-completion-source', {
      metadataKey: 'card-completion-source',
      label: t('Completion source'),
      shouldHideLabel: false,
      containsMarkdown: false,
      value: getLaneTitle(board, completedSource.sourceLaneId),
    });
  }

  const archived = getArchivedCardSource(settings, item.data.blockId);
  if (isArchived && archived) {
    push('card-archive-time', {
      metadataKey: 'card-archive-time',
      label: t('Archive time'),
      shouldHideLabel: false,
      containsMarkdown: false,
      value: moment(archived.archivedAt),
      format: archived.archiveDateFormat || stateManager.getSetting('archive-date-format'),
    });

    push('card-archive-source', {
      metadataKey: 'card-archive-source',
      label: t('Archive source'),
      shouldHideLabel: false,
      containsMarkdown: false,
      value: getLaneTitle(board, archived.sourceLaneId),
    });
  }

  if (tags?.length) {
    push('tags', {
      metadataKey: 'tags',
      label: t('Tags'),
      shouldHideLabel: false,
      containsMarkdown: false,
      value: tags,
    });
  }

  if (fileMetadata) {
    const keys = fileMetadataOrder?.length ? fileMetadataOrder : Object.keys(fileMetadata);
    for (const key of keys) {
      const data = fileMetadata[key];
      if (data) push(`card-file-${key}`, data);
    }
  }

  if (inlineMetadata?.length) {
    const metadataKeys = (stateManager.getSetting('metadata-keys') || []) as DataKey[];

    inlineMetadata.forEach((field, index) => {
      const data = parseMetadataWithOptions(field, metadataKeys);
      const isTaskField = taskFields.has(field.key);
      const label = isTaskField ? lableToName(field.key) : data.label || field.key;

      push(`card-inline-${index}`, {
        ...data,
        label,
        shouldHideLabel: false,
        value: parseDataviewValue(field.value),
      });
    });
  }

  flowHistory.forEach((record: PersistedFlowRecord, index) => {
    push(`card-flow-record-${index}`, {
      metadataKey: `card-flow-record-${index}`,
      label: record.back ? t('Back') : t('Flow'),
      shouldHideLabel: false,
      containsMarkdown: false,
      value: `${getLaneTitle(board, record.fromLaneId)} → ${getLaneTitle(
        board,
        record.toLaneId
      )} (${moment(record.at).format('YYYY-MM-DD HH:mm:ss')})`,
      variant: record.back ? 'back' : 'flow',
    });
  });

  return { metadata, order };
}

const CardDetail = memo(function CardDetail({ cardKey }: { cardKey: string }) {
  const { view, stateManager, boardModifiers } = useContext(KanbanContext);
  const board = stateManager.useState();
  const lookup = useMemo(() => resolveCardLookup(board, cardKey), [board, cardKey]);

  const [isEditing, setIsEditing] = useState(false);
  const draftRef = useRef('');
  const editorRef = useRef<EditorView>();

  useEffect(() => {
    if (!isEditing) return;

    const win = view.getWindow();
    const id = win.setTimeout(() => editorRef.current?.focus(), 0);

    return () => win.clearTimeout(id);
  }, [isEditing, view]);

  const save = useCallback(() => {
    const current = resolveCardLookup(stateManager.state, cardKey);

    if (!current) {
      setIsEditing(false);
      return;
    }

    const content = draftRef.current.trim();
    if (!content || content === current.item.data.titleRaw) {
      setIsEditing(false);
      return;
    }

    const updated = stateManager.updateItemContent(current.item, content);
    boardModifiers.updateItemById(cardKey, updated);
    setIsEditing(false);
  }, [cardKey, stateManager, boardModifiers]);

  const startEditing = useCallback(() => {
    if (!lookup) return;
    draftRef.current = lookup.item.data.titleRaw;
    setIsEditing(true);
  }, [lookup]);

  const { metadata, order } = useMemo(
    () => buildDetailMetadata(board, lookup, stateManager),
    [board, lookup, stateManager]
  );

  if (!lookup) {
    return <div className={c('card-detail-empty')}>{t('Card no longer exists')}</div>;
  }

  const { item } = lookup;

  return (
    <>
      <div
        className={classcat([c('card-detail-content'), !isEditing && 'is-clickable'])}
        onClick={isEditing ? undefined : startEditing}
        title={isEditing ? undefined : t('Edit content')}
      >
        {isEditing ? (
          <MarkdownEditor
            className={c('card-detail-editor-inner')}
            editorRef={editorRef}
            editState={EditingState.cancel}
            value={item.data.titleRaw}
            onEnter={(cm, mod) => {
              if (mod) {
                save();
                return true;
              }

              // 普通 Enter 换行;Ctrl/Cmd+Enter 保存
              return false;
            }}
            onEscape={() => {
              setIsEditing(false);
              return true;
            }}
            onSubmit={save}
            onBlur={save}
            onChange={(update) => {
              if (update.docChanged) {
                draftRef.current = update.state.doc.toString();
              }
            }}
          />
        ) : (
          <CardDetailMarkdown
            view={view}
            stateManager={stateManager}
            markdown={item.data.title}
          />
        )}
      </div>

      {metadata && order.length > 0 && (
        <div className={c('card-detail-fields')}>
          {order.map((key) => {
            const data = metadata[key];
            if (!data) return null;

            const variant = (data as DetailMetadataValue).variant;

            return (
              <div key={key} className={c('card-detail-field')}>
                <span className={c('card-detail-field-label')}>{data.label || key}:</span>
                <div
                  className={classcat([
                    c('card-detail-field-value'),
                    variant && 'has-tag',
                    variant && `is-${variant}`,
                  ])}
                >
                  {key === 'tags' ? (
                    <Tags tags={data.value as string[]} alwaysShow />
                  ) : (
                    <MetadataValue data={data} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
});

export interface OpenCardDetailOptions {
  view: KanbanView;
  stateManager: StateManager;
  boardModifiers: BoardModifiers;
  cardKey: string;
}

class CardDetailModal extends Modal {
  constructor(private options: OpenCardDetailOptions) {
    super(options.stateManager.app);
  }

  onOpen() {
    // Obsidian 原生 .modal-title 默认居中，用内联样式确保标题左对齐
    this.titleEl.empty();
    this.titleEl.setCssStyles({
      display: 'flex',
      alignItems: 'center',
      flex: '1 1 auto',
      minWidth: '0',
      textAlign: 'left',
      fontSize: 'var(--font-ui-large)',
      fontWeight: 'var(--font-semibold)',
      lineHeight: '1.4',
    });
    this.titleEl.setText(t('Card details'));

    this.modalEl.addClass(c('card-detail-modal'));

    const { view, stateManager, boardModifiers, cardKey } = this.options;

    // 用卡片所在列的自定义颜色作为弹窗的强调色
    const lookup = resolveCardLookup(stateManager.state, cardKey);
    const lane = lookup?.laneId
      ? stateManager.state.children.find((child) => child.id === lookup.laneId)
      : undefined;
    if (lane?.data.backgroundColor) {
      this.modalEl.style.setProperty('--card-detail-accent', lane.data.backgroundColor);
    }

    render(
      <KanbanContext.Provider
        value={{
          view,
          stateManager,
          boardModifiers,
          filePath: stateManager.file.path,
        }}
      >
        <CardDetail cardKey={cardKey} />
      </KanbanContext.Provider>,
      this.contentEl
    );
  }

  onClose() {
    render(null, this.contentEl);
    this.contentEl.empty();
  }
}

export function openCardDetailModal(options: OpenCardDetailOptions) {
  new CardDetailModal(options).open();
}
