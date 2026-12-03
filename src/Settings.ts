 

import update, { Spec } from 'immutability-helper';
import {
  App,
  DropdownComponent,
  Modal,
  PluginSettingTab,
  Setting,
  TextComponent,
  ToggleComponent,
} from 'obsidian';

import { KanbanView } from './KanbanView';
import {
  c,
  generateInstanceId,
  getDefaultDateFormat,
  getDefaultTimeFormat,
} from './components/helpers';
import {
  DataKey,
  DateColor,
  DateColorSetting,
  DateColorSettingTemplate,
  MetadataSetting,
  MetadataSettingTemplate,
  TagColor,
  TagColorSetting,
  TagColorSettingTemplate,
  TagSort,
  TagSortSetting,
  TagSortSettingTemplate,
} from './components/types';
import { getParentWindow } from './dnd/util/getWindow';
import { defaultArchiveDateSeparator } from './helpers/archiveDate';
import { PersistedCard } from './helpers/cardSettings';
import { KanbanLanguage, setKanbanLanguage, t } from './lang/helpers';
import KanbanPlugin from './main';
import { frontmatterKey } from './parsers/common';
import {
  createSearchSelect,
  defaultDateTrigger,
  defaultMetadataPosition,
  defaultTimeTrigger,
  getListOptions,
} from './settingHelpers';
import { cleanUpDateSettings, renderDateSettings } from './settings/DateColorSettings';
import { cleanupMetadataSettings, renderMetadataSettings } from './settings/MetadataSettings';
import { cleanUpTagSettings, renderTagSettings } from './settings/TagColorSettings';
import { cleanUpTagSortSettings, renderTagSortSettings } from './settings/TagSortSettings';

const numberRegEx = /^\d+(?:\.\d+)?$/;

export type KanbanFormat = 'basic' | 'board' | 'table' | 'list';

export interface PersistedLaneSortRule {
  type: string;
  order?: 'asc' | 'desc';
}

export const noDefaultCompleteLaneId = 'none';
export type DefaultCompleteLaneId = string;

export interface PersistedLaneSetting {
  id: string;
  'list-collapse'?: boolean;
  'default-complete-lane-id'?: DefaultCompleteLaneId;
  'next-lane-id'?: string;
  'show-flow-time'?: boolean;
  'show-flow-buttons'?: boolean;
  'background-color'?: string;
  'group-by'?: 'created-time' | 'completed-time';
  'sort-rule'?: PersistedLaneSortRule;
  'show-created-time'?: boolean;
  'show-completed-time'?: boolean;
}

export interface KanbanSettings {
  __settingMigrations?: Record<string, boolean>;
  [frontmatterKey]?: KanbanFormat;
  'append-archive-date'?: boolean;
  'archive-date-format'?: string;
  'archive-date-separator'?: string;
  'archive-with-date'?: boolean;
  cards?: PersistedCard[];
  'date-colors'?: DateColor[];
  'date-display-format'?: string;
  'date-format'?: string;
  'date-picker-week-start'?: number;
  'date-time-display-format'?: string;
  'date-trigger'?: string;
  'card-created-time-format'?: string;
  'card-completed-time-format'?: string;
  'manual-completed-card-insertion-method'?: 'prepend' | 'append';
  'default-complete-lane-id'?: DefaultCompleteLaneId;
  'default-complete-lane-ids'?: Record<string, DefaultCompleteLaneId>;
  lanes?: PersistedLaneSetting[];
  'lane-background-colors'?: Record<string, string>;
  'full-list-lane-width'?: boolean;
  'hide-card-count'?: boolean;
  'show-partial-card-content'?: boolean;
  'card-content-lines'?: number;
  'inline-metadata-position'?: 'body' | 'footer' | 'metadata-table';
  'lane-width'?: number;
  language?: KanbanLanguage;
  'link-date-to-daily-note'?: boolean;
  'list-collapse'?: boolean[];
  'max-archive-size'?: number;
  'metadata-keys'?: DataKey[];
  'move-dates'?: boolean;
  'move-tags'?: boolean;
  'move-task-metadata'?: boolean;
  'new-card-insertion-method'?: 'prepend' | 'prepend-compact' | 'append';
  'new-board-template'?: string;
  'new-line-trigger'?: 'enter' | 'shift-enter';
  'new-note-folder'?: string;
  'new-note-template'?: string;
  'show-flow-button-on-card'?: boolean;
  'max-flow-history'?: number;
  'show-toggle-all-flow-buttons'?: boolean;
  'show-toggle-all-flow-time'?: boolean;
  'show-add-list'?: boolean;
  'show-archive-all'?: boolean;
  'show-archive-toggle'?: boolean;
  'show-card-archive-time-in-archive-lane'?: boolean;
  'show-board-settings'?: boolean;
  'show-toggle-all-card-created-times'?: boolean;
  'show-toggle-all-card-completed-times'?: boolean;
  'group-cards-by-created-time'?: boolean;
  'group-cards-by-completed-time'?: boolean;
  'show-card-created-time'?: boolean;
  'show-card-created-time-in-complete-lane'?: boolean;
  'show-card-completed-time-in-complete-lane'?: boolean;
  'show-checkboxes'?: boolean;
  'show-relative-date'?: boolean;
  'show-search'?: boolean;
  'show-set-view'?: boolean;
  'show-view-as-markdown'?: boolean;
  'table-sizing'?: Record<string, number>;
  'tag-action'?: 'kanban' | 'obsidian';
  'tag-colors'?: TagColor[];
  'tag-sort'?: TagSort[];
  'time-format'?: string;
  'time-trigger'?: string;
}

export interface KanbanViewSettings {
  [frontmatterKey]?: KanbanFormat;
  'list-collapse'?: boolean[];
  'show-archive'?: boolean;
  'time-group-collapse'?: Record<string, boolean>;
}

export const settingKeyLookup: Set<keyof KanbanSettings> = new Set([
  frontmatterKey,
  'append-archive-date',
  'archive-date-format',
  'archive-date-separator',
  'archive-with-date',
  'cards',
  'date-colors',
  'date-display-format',
  'date-format',
  'date-picker-week-start',
  'date-time-display-format',
  'date-trigger',
  'card-created-time-format',
  'card-completed-time-format',
  'manual-completed-card-insertion-method',
  'default-complete-lane-id',
  'default-complete-lane-ids',
  'lanes',
  'lane-background-colors',
  'full-list-lane-width',
  'hide-card-count',
  'show-partial-card-content',
  'card-content-lines',
  'inline-metadata-position',
  'lane-width',
  'language',
  'link-date-to-daily-note',
  'max-archive-size',
  'metadata-keys',
  'move-dates',
  'move-tags',
  'move-task-metadata',
  'new-card-insertion-method',
  'new-board-template',
  'new-line-trigger',
  'new-note-folder',
  'new-note-template',
  'show-flow-button-on-card',
  'max-flow-history',
  'show-toggle-all-flow-buttons',
  'show-toggle-all-flow-time',
  'show-add-list',
  'show-archive-all',
  'show-archive-toggle',
  'show-card-archive-time-in-archive-lane',
  'show-board-settings',
  'show-toggle-all-card-created-times',
  'show-toggle-all-card-completed-times',
  'group-cards-by-created-time',
  'group-cards-by-completed-time',
  'show-card-created-time',
  'show-card-created-time-in-complete-lane',
  'show-card-completed-time-in-complete-lane',
  'show-checkboxes',
  'show-relative-date',
  'show-search',
  'show-set-view',
  'show-view-as-markdown',
  'table-sizing',
  'tag-action',
  'tag-colors',
  'tag-sort',
  'time-format',
  'time-trigger',
]);

export type SettingRetriever = <K extends keyof KanbanSettings>(
  key: K,
  supplied?: KanbanSettings
) => KanbanSettings[K];

export interface SettingRetrievers {
  getGlobalSettings: () => KanbanSettings;
  getGlobalSetting: SettingRetriever;
  getSetting: SettingRetriever;
}

export interface SettingsManagerConfig {
  onSettingsChange: (newSettings: KanbanSettings) => void;
}

export class SettingsManager {
  win: Window;
  app: App;
  plugin: KanbanPlugin;
  config: SettingsManagerConfig;
  settings: KanbanSettings;
  cleanupFns: Array<() => void> = [];
  applyDebounceTimer: number = 0;

  constructor(plugin: KanbanPlugin, config: SettingsManagerConfig, settings: KanbanSettings) {
    this.app = plugin.app;
    this.plugin = plugin;
    this.config = config;
    this.settings = settings;
  }

  applySettingsUpdate(spec: Spec<KanbanSettings>) {
    this.win.clearTimeout(this.applyDebounceTimer);

    this.applyDebounceTimer = this.win.setTimeout(() => {
      this.settings = update(this.settings, spec);
      this.config.onSettingsChange(this.settings);
    }, 1000);
  }

  applySettingsUpdateNow(spec: Spec<KanbanSettings>) {
    this.win.clearTimeout(this.applyDebounceTimer);
    this.settings = update(this.settings, spec);
    this.config.onSettingsChange(this.settings);
  }

  getSetting<K extends keyof KanbanSettings>(
    key: K,
    local: boolean
  ): [KanbanSettings[K], KanbanSettings[K] | undefined] {
    if (local) {
      return [this.settings[key], this.plugin.settings[key]];
    }

    return [this.settings[key], undefined];
  }

  constructUI(contentEl: HTMLElement, heading: string, local: boolean) {
    this.win = contentEl.win;

    const { templateFiles, vaultFolders, templateWarning } = getListOptions(this.app);

    contentEl.createEl('h3', { text: heading });

    if (local) {
      contentEl.createEl('p', {
        text: t('These settings will take precedence over the default Kanban board settings.'),
      });
    } else {
      contentEl.createEl('p', {
        text: t(
          'Set the default Kanban board settings. Settings can be overridden on a board-by-board basis.'
        ),
      });
    }

    if (!local) {
      new Setting(contentEl)
        .setName(t('Language'))
        .setDesc(t('Select the Kanban plugin language.'))
        .addDropdown((dropdown) => {
          dropdown.addOption('auto', t('Auto (follow system)'));
          dropdown.addOption('en', 'English');
          dropdown.addOption('zh', '中文');

          const [value] = this.getSetting('language', local);

          dropdown.setValue(value || 'auto');
          dropdown.onChange((value) => {
            const lang = value as KanbanLanguage;
            setKanbanLanguage(lang);

            if (lang === 'auto') {
              this.applySettingsUpdateNow({
                $unset: ['language'],
              });
            } else {
              this.applySettingsUpdateNow({
                language: {
                  $set: lang,
                },
              });
            }

            this.plugin.settingsTab.display();

            // 语言变化需实时生效:刷新所有已打开看板的命令式 UI(板头按钮 tooltip 等)
            // 以及响应式渲染(卡片/列菜单文案随下次渲染更新,softRefresh 立即触发重渲染)
            this.plugin.stateManagers.forEach((stateManager) => {
              stateManager.viewSet.forEach((view) => {
                view.initHeaderButtons();
              });
              stateManager.softRefresh();
            });
          });
        });
    }

    new Setting(contentEl)
      .setName(t('Display card checkbox'))
      .setDesc(t('When toggled, a checkbox will be displayed with each card'))
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('show-checkboxes', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            } else {
              toggle.setValue(true);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'show-checkboxes': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('show-checkboxes', local);
                toggleComponent.setValue(globalValue ?? true);

              this.applySettingsUpdate({
                $unset: ['show-checkboxes'],
              });
            });
        });
      });

    contentEl.createEl('h4', { text: t('Partial card content in lists') });

    new Setting(contentEl)
      .setName(t('Show partial card content in lists'))
      .setDesc(t('When toggled, cards in lists display only the first few lines of their content.'))
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('show-partial-card-content', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            } else {
              toggle.setValue(false);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'show-partial-card-content': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('show-partial-card-content', local);
                toggleComponent.setValue(!!globalValue);

                this.applySettingsUpdate({
                  $unset: ['show-partial-card-content'],
                });
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Lines to show'))
      .setDesc(t('Number of source lines to display on a card. Must be greater than 0.'))
      .then((setting) => {
        let textComponent: TextComponent;

        setting
          .addText((text) => {
            textComponent = text;

            const [value, globalValue] = this.getSetting('card-content-lines', local);

            text.inputEl.setAttr('type', 'number');
            text.inputEl.placeholder = `${globalValue ?? 1} (default)`;
            text.inputEl.value = value != null ? value.toString() : '';

            text.onChange((val) => {
              if (val && /^[1-9]\d*$/.test(val.trim())) {
                text.inputEl.removeClass('error');

                this.applySettingsUpdate({
                  'card-content-lines': {
                    $set: parseInt(val.trim(), 10),
                  },
                });

                return;
              }

              if (val) {
                text.inputEl.addClass('error');
              }

              this.applySettingsUpdate({
                $unset: ['card-content-lines'],
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('card-content-lines', local);
                textComponent.inputEl.value = '';
                textComponent.inputEl.removeClass('error');
                textComponent.inputEl.placeholder = `${globalValue ?? 1} (default)`;

                this.applySettingsUpdate({
                  $unset: ['card-content-lines'],
                });
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Show flow buttons on cards'))
      .setDesc(
        t(
          'When enabled, cards show buttons to flow back to the previous list or flow to the next list.'
        )
      )
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        // 总开关重新开启时,清除板头/列菜单批量隐藏留下的列级覆盖,恢复按钮显示
        const resetFlowButtonVisibility = () => {
          this.plugin.stateManagers.forEach((stateManager) => {
            stateManager.clearLaneFlowButtonOverrides();
          });
        };

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('show-flow-button-on-card', local);
            // 跟踪当前值,用于在 onChange 时判断是否为“关闭→开启”的切换
            let lastValue = value !== undefined ? value : globalValue;

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            } else {
              toggle.setValue(true);
            }

            toggle.onChange((newValue) => {
              // 从关闭切到开启:清掉列级隐藏,按钮恢复显示
              if (newValue && lastValue === false) {
                resetFlowButtonVisibility();
              }

              lastValue = newValue;

              this.applySettingsUpdate({
                'show-flow-button-on-card': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('show-flow-button-on-card', local);
                toggleComponent.setValue(globalValue ?? true);

                // 之前显式关闭、重置后回到开启:同样清除列级隐藏
                if ((globalValue ?? true) && lastValue === false) {
                  resetFlowButtonVisibility();
                }

                lastValue = globalValue;

                this.applySettingsUpdate({
                  $unset: ['show-flow-button-on-card'],
                });
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Max flow history'))
      .setDesc(
        t(
          'Maximum number of flow records kept per card (flow + back). Oldest records are removed first. Set 0 to keep none, or -1 for no limit.'
        )
      )
      .addText((text) => {
        const [value, globalValue] = this.getSetting('max-flow-history', local);

        text.inputEl.setAttr('type', 'number');
        text.inputEl.placeholder = `${globalValue ?? 99} (default)`;
        text.inputEl.value = value !== undefined ? value.toString() : '';

        text.onChange((val) => {
          if (val && /^-?\d+$/.test(val.trim())) {
            text.inputEl.removeClass('error');

            this.applySettingsUpdate({
              'max-flow-history': {
                $set: parseInt(val.trim()),
              },
            });

            return;
          }

          if (val) {
            text.inputEl.addClass('error');
          }

          this.applySettingsUpdate({
            $unset: ['max-flow-history'],
          });
        });
      });

    new Setting(contentEl)
      .setName(t('New line trigger'))
      .setDesc(
        t(
          'Select whether Enter or Shift+Enter creates a new line. The opposite of what you choose will create and complete editing of cards and lists.'
        )
      )
      .addDropdown((dropdown) => {
        dropdown.addOption('shift-enter', t('Shift + Enter'));
        dropdown.addOption('enter', t('Enter'));

        const [value, globalValue] = this.getSetting('new-line-trigger', local);

        dropdown.setValue((value) || (globalValue) || 'shift-enter');
        dropdown.onChange((value) => {
          this.applySettingsUpdate({
            'new-line-trigger': {
              $set: value as 'enter' | 'shift-enter',
            },
          });
        });
      });

    new Setting(contentEl)
      .setName(t('Prepend / append new cards'))
      .setDesc(
        t('This setting controls whether new cards are added to the beginning or end of the list.')
      )
      .addDropdown((dropdown) => {
        dropdown.addOption('prepend', t('Prepend'));
        dropdown.addOption('prepend-compact', t('Prepend (compact)'));
        dropdown.addOption('append', t('Append'));

        const [value, globalValue] = this.getSetting('new-card-insertion-method', local);

        dropdown.setValue((value) || (globalValue) || 'append');
        dropdown.onChange((value) => {
          this.applySettingsUpdate({
            'new-card-insertion-method': {
              $set: value as 'prepend' | 'append',
            },
          });
        });
      });

    new Setting(contentEl)
      .setName(t('Completed card placement in manual-order complete lists'))
      .setDesc(
        t(
          'When a complete list uses manual order, cards completed by checkbox will be added to the beginning or end of the list.'
        )
      )
      .addDropdown((dropdown) => {
        dropdown.addOption('prepend', t('Prepend'));
        dropdown.addOption('append', t('Append'));

        const [value, globalValue] = this.getSetting(
          'manual-completed-card-insertion-method',
          local
        );

        dropdown.setValue((value) || (globalValue) || 'prepend');
        dropdown.onChange((value) => {
          this.applySettingsUpdate({
            'manual-completed-card-insertion-method': {
              $set: value as 'prepend' | 'append',
            },
          });
        });
      });

    new Setting(contentEl)
      .setName(t('Hide card counts in list titles'))
      .setDesc(t('When toggled, card counts are hidden from the list title'))
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('hide-card-count', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'hide-card-count': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('hide-card-count', local);
                toggleComponent.setValue(!!globalValue);

                this.applySettingsUpdate({
                  $unset: ['hide-card-count'],
                });
              });
          });
      });

    new Setting(contentEl)
      .setName(t('List width'))
      .setDesc(t('Enter a number to set the list width in pixels.'))
      .addText((text) => {
        const [value, globalValue] = this.getSetting('lane-width', local);

        text.inputEl.setAttr('type', 'number');
        text.inputEl.placeholder = `${globalValue ? globalValue : '272'} (default)`;
        text.inputEl.value = value ? value.toString() : '';

        text.onChange((val) => {
          if (val && numberRegEx.test(val)) {
            text.inputEl.removeClass('error');

            this.applySettingsUpdate({
              'lane-width': {
                $set: parseInt(val),
              },
            });

            return;
          }

          if (val) {
            text.inputEl.addClass('error');
          }

          this.applySettingsUpdate({
            $unset: ['lane-width'],
          });
        });
      });

    new Setting(contentEl).setName(t('Expand lists to full width in list view')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('full-list-lane-width', local);

          if (value !== undefined) {
            toggle.setValue(value);
          } else if (globalValue !== undefined) {
            toggle.setValue(globalValue);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'full-list-lane-width': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('full-list-lane-width', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['full-list-lane-width'],
              });
            });
        });
    });

    new Setting(contentEl)
      .setName(t('Maximum number of archived cards'))
      .setDesc(
        t(
          "Archived cards can be viewed in markdown mode. This setting will begin removing old cards once the limit is reached. Setting this value to -1 will allow a board's archive to grow infinitely."
        )
      )
      .addText((text) => {
        const [value, globalValue] = this.getSetting('max-archive-size', local);

        text.inputEl.setAttr('type', 'number');
        text.inputEl.placeholder = `${globalValue ? globalValue : '-1'} (default)`;
        text.inputEl.value = value ? value.toString() : '';

        text.onChange((val) => {
          if (val && numberRegEx.test(val)) {
            text.inputEl.removeClass('error');

            this.applySettingsUpdate({
              'max-archive-size': {
                $set: parseInt(val),
              },
            });

            return;
          }

          if (val) {
            text.inputEl.addClass('error');
          }

          this.applySettingsUpdate({
            $unset: ['max-archive-size'],
          });
        });
      });

    new Setting(contentEl)
      .setName(t('Note template'))
      .setDesc(t('This template will be used when creating new notes from Kanban cards.'))
      .then(
        createSearchSelect({
          choices: templateFiles,
          key: 'new-note-template',
          warningText: templateWarning,
          local,
          placeHolderStr: t('No template'),
          manager: this,
        })
      );

    new Setting(contentEl)
      .setName(t('Note folder'))
      .setDesc(
        t(
          'Notes created from Kanban cards will be placed in this folder. If blank, they will be placed in the default location for this vault.'
        )
      )
      .then(
        createSearchSelect({
          choices: vaultFolders,
          key: 'new-note-folder',
          local,
          placeHolderStr: t('Default folder'),
          manager: this,
        })
      );

    // 看板模板仅用于新建全局看板,单板设置(独立看板设置)中无意义,不显示
    if (!local) {
      new Setting(contentEl)
        .setName(t('Board template'))
        .setDesc(t('This template will be used when creating new Kanban boards.'))
        .then(
          createSearchSelect({
            choices: templateFiles,
            key: 'new-board-template',
            warningText: templateWarning,
            local,
            placeHolderStr: t('No template'),
            manager: this,
          })
        );
    }

    contentEl.createEl('h4', { text: t('Tags') });

    new Setting(contentEl)
      .setName(t('Move tags to card footer'))
      .setDesc(
        t("When toggled, tags will be displayed in the card's footer instead of the card's body.")
      )
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('move-tags', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'move-tags': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('move-tags', local);
                toggleComponent.setValue(!!globalValue);

                this.applySettingsUpdate({
                  $unset: ['move-tags'],
                });
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Tag click action'))
      .setDesc(
        t(
          'This setting controls whether clicking the tags displayed below the card title opens the Obsidian search or the Kanban board search.'
        )
      )
      .addDropdown((dropdown) => {
        dropdown.addOption('kanban', t('Search Kanban Board'));
        dropdown.addOption('obsidian', t('Search Obsidian Vault'));

        const [value, globalValue] = this.getSetting('tag-action', local);

        dropdown.setValue((value) || (globalValue) || 'obsidian');
        dropdown.onChange((value) => {
          this.applySettingsUpdate({
            'tag-action': {
              $set: value as 'kanban' | 'obsidian',
            },
          });
        });
      });

    new Setting(contentEl).then((setting) => {
      const [value, globalValue] = this.getSetting('tag-sort', local);

      const keys: TagSortSetting[] = ((value || globalValue || [])).map((k) => {
        return {
          ...TagSortSettingTemplate,
          id: generateInstanceId(),
          data: k,
        };
      });

      renderTagSortSettings(setting.settingEl, contentEl, keys, (keys: TagSortSetting[]) =>
        this.applySettingsUpdate({
          'tag-sort': {
            $set: keys.map((k) => k.data),
          },
        })
      );

      this.cleanupFns.push(() => {
        if (setting.settingEl) {
          cleanUpTagSortSettings(setting.settingEl);
        }
      });
    });

    new Setting(contentEl).then((setting) => {
      const [value] = this.getSetting('tag-colors', local);

      const keys: TagColorSetting[] = ((value || [])).map((k) => {
        return {
          ...TagColorSettingTemplate,
          id: generateInstanceId(),
          data: k,
        };
      });

      renderTagSettings(setting.settingEl, keys, (keys: TagColorSetting[]) =>
        this.applySettingsUpdate({
          'tag-colors': {
            $set: keys.map((k) => k.data),
          },
        })
      );

      this.cleanupFns.push(() => {
        if (setting.settingEl) {
          cleanUpTagSettings(setting.settingEl);
        }
      });
    });

    contentEl.createEl('h4', { text: t('Date & Time') });

    new Setting(contentEl)
      .setName(t('Move dates to card footer'))
      .setDesc(
        t("When toggled, dates will be displayed in the card's footer instead of the card's body.")
      )
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('move-dates', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'move-dates': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('move-dates', local);
                toggleComponent.setValue((globalValue) ?? true);

                this.applySettingsUpdate({
                  $unset: ['move-dates'],
                });
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Date trigger'))
      .setDesc(t('When this is typed, it will trigger the date selector'))
      .addText((text) => {
        const [value, globalValue] = this.getSetting('date-trigger', local);

        if (value || globalValue) {
          text.setValue((value || globalValue));
        }

        text.setPlaceholder((globalValue) || defaultDateTrigger);

        text.onChange((newValue) => {
          if (newValue) {
            this.applySettingsUpdate({
              'date-trigger': {
                $set: newValue,
              },
            });
          } else {
            this.applySettingsUpdate({
              $unset: ['date-trigger'],
            });
          }
        });
      });

    new Setting(contentEl)
      .setName(t('Time trigger'))
      .setDesc(t('When this is typed, it will trigger the time selector'))
      .addText((text) => {
        const [value, globalValue] = this.getSetting('time-trigger', local);

        if (value || globalValue) {
          text.setValue((value || globalValue));
        }

        text.setPlaceholder((globalValue) || defaultTimeTrigger);

        text.onChange((newValue) => {
          if (newValue) {
            this.applySettingsUpdate({
              'time-trigger': {
                $set: newValue,
              },
            });
          } else {
            this.applySettingsUpdate({
              $unset: ['time-trigger'],
            });
          }
        });
      });

    new Setting(contentEl).setName(t('Date format')).then((setting) => {
      setting.addMomentFormat((mf) => {
        setting.descEl.appendChild(
          createFragment((frag) => {
            frag.appendText(t('This format will be used when saving dates in markdown.'));
            frag.createEl('br');
            frag.appendText(t('For more syntax, refer to') + ' ');
            frag.createEl(
              'a',
              {
                text: t('format reference'),
                href: 'https://momentjs.com/docs/#/displaying/format/',
              },
              (a) => {
                a.setAttr('target', '_blank');
              }
            );
            frag.createEl('br');
            frag.appendText(t('Your current syntax looks like this') + ': ');
            mf.setSampleEl(frag.createEl('b', { cls: 'u-pop' }));
            frag.createEl('br');
          })
        );

        const [value, globalValue] = this.getSetting('date-format', local);
        const defaultFormat = getDefaultDateFormat(this.app);

        mf.setPlaceholder(defaultFormat);
        mf.setDefaultFormat(defaultFormat);

        if (value || globalValue) {
          mf.setValue((value || globalValue));
        }

        mf.onChange((newValue) => {
          if (newValue) {
            this.applySettingsUpdate({
              'date-format': {
                $set: newValue,
              },
            });
          } else {
            this.applySettingsUpdate({
              $unset: ['date-format'],
            });
          }
        });
      });
    });

    new Setting(contentEl).setName(t('Time format')).then((setting) => {
      setting.addMomentFormat((mf) => {
        setting.descEl.appendChild(
          createFragment((frag) => {
            frag.appendText(t('For more syntax, refer to') + ' ');
            frag.createEl(
              'a',
              {
                text: t('format reference'),
                href: 'https://momentjs.com/docs/#/displaying/format/',
              },
              (a) => {
                a.setAttr('target', '_blank');
              }
            );
            frag.createEl('br');
            frag.appendText(t('Your current syntax looks like this') + ': ');
            mf.setSampleEl(frag.createEl('b', { cls: 'u-pop' }));
            frag.createEl('br');
          })
        );

        const [value, globalValue] = this.getSetting('time-format', local);
        const defaultFormat = getDefaultTimeFormat(this.app);

        mf.setPlaceholder(defaultFormat);
        mf.setDefaultFormat(defaultFormat);

        if (value || globalValue) {
          mf.setValue((value || globalValue));
        }

        mf.onChange((newValue) => {
          if (newValue) {
            this.applySettingsUpdate({
              'time-format': {
                $set: newValue,
              },
            });
          } else {
            this.applySettingsUpdate({
              $unset: ['time-format'],
            });
          }
        });
      });
    });

    new Setting(contentEl).setName(t('Created time format')).then((setting) => {
      setting.addMomentFormat((mf) => {
        setting.descEl.appendChild(
          createFragment((frag) => {
            frag.appendText(t('This format will be used when displaying card created time.'));
            frag.createEl('br');
            frag.appendText(t('For more syntax, refer to') + ' ');
            frag.createEl(
              'a',
              {
                text: t('format reference'),
                href: 'https://momentjs.com/docs/#/displaying/format/',
              },
              (a) => {
                a.setAttr('target', '_blank');
              }
            );
            frag.createEl('br');
            frag.appendText(t('Your current syntax looks like this') + ': ');
            mf.setSampleEl(frag.createEl('b', { cls: 'u-pop' }));
            frag.createEl('br');
          })
        );

        const [value, globalValue] = this.getSetting('card-created-time-format', local);
        const defaultFormat = 'YYYY-MM-DD HH:mm';

        mf.setPlaceholder(defaultFormat);
        mf.setDefaultFormat(defaultFormat);

        if (value || globalValue) {
          mf.setValue((value || globalValue));
        }

        mf.onChange((newValue) => {
          if (newValue) {
            this.applySettingsUpdate({
              'card-created-time-format': {
                $set: newValue,
              },
            });
          } else {
            this.applySettingsUpdate({
              $unset: ['card-created-time-format'],
            });
          }
        });
      });
    });

    new Setting(contentEl)
      .setName(t('Show created time in complete lists'))
      .setDesc(t('When toggled, created time will be displayed on cards in complete lists.'))
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting(
              'show-card-created-time-in-complete-lane',
              local
            );

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'show-card-created-time-in-complete-lane': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting(
                  'show-card-created-time-in-complete-lane',
                  local
                );
                toggleComponent.setValue(!!globalValue);

                this.applySettingsUpdate({
                  $unset: ['show-card-created-time-in-complete-lane'],
                });
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Group cards by created time'))
      .setDesc(t('When toggled, cards will be grouped by created date.'))
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('group-cards-by-created-time', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            } else {
              toggle.setValue(true);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'group-cards-by-created-time': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('group-cards-by-created-time', local);
                toggleComponent.setValue(globalValue ?? true);

                this.applySettingsUpdate({
                  $unset: ['group-cards-by-created-time'],
                });
              });
          });
      });

    new Setting(contentEl).setName(t('Completed time format')).then((setting) => {
      setting.addMomentFormat((mf) => {
        setting.descEl.appendChild(
          createFragment((frag) => {
            frag.appendText(t('This format will be used when displaying card completed time.'));
            frag.createEl('br');
            frag.appendText(t('For more syntax, refer to') + ' ');
            frag.createEl(
              'a',
              {
                text: t('format reference'),
                href: 'https://momentjs.com/docs/#/displaying/format/',
              },
              (a) => {
                a.setAttr('target', '_blank');
              }
            );
            frag.createEl('br');
            frag.appendText(t('Your current syntax looks like this') + ': ');
            mf.setSampleEl(frag.createEl('b', { cls: 'u-pop' }));
            frag.createEl('br');
          })
        );

        const [value, globalValue] = this.getSetting('card-completed-time-format', local);
        const defaultFormat = 'YYYY-MM-DD HH:mm';

        mf.setPlaceholder(defaultFormat);
        mf.setDefaultFormat(defaultFormat);

        if (value || globalValue) {
          mf.setValue((value || globalValue));
        }

        mf.onChange((newValue) => {
          if (newValue) {
            this.applySettingsUpdate({
              'card-completed-time-format': {
                $set: newValue,
              },
            });
          } else {
            this.applySettingsUpdate({
              $unset: ['card-completed-time-format'],
            });
          }
        });
      });
    });

    new Setting(contentEl)
      .setName(t('Group cards by completed time'))
      .setDesc(t('When toggled, cards will be grouped by completed date.'))
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('group-cards-by-completed-time', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            } else {
              toggle.setValue(true);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'group-cards-by-completed-time': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('group-cards-by-completed-time', local);
                toggleComponent.setValue(globalValue ?? true);

                this.applySettingsUpdate({
                  $unset: ['group-cards-by-completed-time'],
                });
              });
          });
      });

    new Setting(contentEl).setName(t('Date display format')).then((setting) => {
      setting.addMomentFormat((mf) => {
        setting.descEl.appendChild(
          createFragment((frag) => {
            frag.appendText(t('This format will be used when displaying dates in Kanban cards.'));
            frag.createEl('br');
            frag.appendText(t('For more syntax, refer to') + ' ');
            frag.createEl(
              'a',
              {
                text: t('format reference'),
                href: 'https://momentjs.com/docs/#/displaying/format/',
              },
              (a) => {
                a.setAttr('target', '_blank');
              }
            );
            frag.createEl('br');
            frag.appendText(t('Your current syntax looks like this') + ': ');
            mf.setSampleEl(frag.createEl('b', { cls: 'u-pop' }));
            frag.createEl('br');
          })
        );

        const [value, globalValue] = this.getSetting('date-display-format', local);
        const defaultFormat = getDefaultDateFormat(this.app);

        mf.setPlaceholder(defaultFormat);
        mf.setDefaultFormat(defaultFormat);

        if (value || globalValue) {
          mf.setValue((value || globalValue));
        }

        mf.onChange((newValue) => {
          if (newValue) {
            this.applySettingsUpdate({
              'date-display-format': {
                $set: newValue,
              },
            });
          } else {
            this.applySettingsUpdate({
              $unset: ['date-display-format'],
            });
          }
        });
      });
    });

    new Setting(contentEl)
      .setName(t('Show relative date'))
      .setDesc(
        t(
          "When toggled, cards will display the distance between today and the card's date. eg. 'In 3 days', 'A month ago'. Relative dates will not be shown for dates from the Tasks and Dataview plugins."
        )
      )
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('show-relative-date', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'show-relative-date': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('show-relative-date', local);
                toggleComponent.setValue(!!globalValue);

                this.applySettingsUpdate({
                  $unset: ['show-relative-date'],
                });
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Link dates to daily notes'))
      .setDesc(t('When toggled, dates will link to daily notes. Eg. [[2021-04-26]]'))
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('link-date-to-daily-note', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'link-date-to-daily-note': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('link-date-to-daily-note', local);
                toggleComponent.setValue(!!globalValue);

                this.applySettingsUpdate({
                  $unset: ['link-date-to-daily-note'],
                });
              });
          });
      });

    new Setting(contentEl).then((setting) => {
      const [value] = this.getSetting('date-colors', local);

      const keys: DateColorSetting[] = ((value || [])).map((k) => {
        return {
          ...DateColorSettingTemplate,
          id: generateInstanceId(),
          data: k,
        };
      });

      renderDateSettings(
        setting.settingEl,
        keys,
        (keys: DateColorSetting[]) =>
          this.applySettingsUpdate({
            'date-colors': {
              $set: keys.map((k) => k.data),
            },
          }),
        () => {
          const [value, globalValue] = this.getSetting('date-display-format', local);
          const defaultFormat = getDefaultDateFormat(this.app);
          return (value) || (globalValue) || defaultFormat;
        },
        () => {
          const [value, globalValue] = this.getSetting('time-format', local);
          const defaultFormat = getDefaultTimeFormat(this.app);
          return (value) || (globalValue) || defaultFormat;
        }
      );

      this.cleanupFns.push(() => {
        if (setting.settingEl) {
          cleanUpDateSettings(setting.settingEl);
        }
      });
    });

    new Setting(contentEl)
      .setName(t('Add date and time to archived cards'))
      .setDesc(
        t(
          'When toggled, the current date and time will be added to the card title when it is archived. Eg. - [ ] 2021-05-14 10:00am My card title'
        )
      )
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('archive-with-date', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'archive-with-date': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('archive-with-date', local);
                toggleComponent.setValue(!!globalValue);

                this.applySettingsUpdate({
                  $unset: ['archive-with-date'],
                });
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Add archive date/time after card title'))
      .setDesc(
        t(
          'When toggled, the archived date/time will be added after the card title, e.g.- [ ] My card title 2021-05-14 10:00am. By default, it is inserted before the title.'
        )
      )
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('append-archive-date', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'append-archive-date': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('append-archive-date', local);
                toggleComponent.setValue(!!globalValue);

                this.applySettingsUpdate({
                  $unset: ['append-archive-date'],
                });
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Archive date/time separator'))
      .setDesc(t('This will be used to separate the archived date/time from the title'))
      .then((setting) => {
        let textComponent: TextComponent;

        setting
          .addText((text) => {
            textComponent = text;

            const [value, globalValue] = this.getSetting('archive-date-separator', local);
            const defaultValue =
              typeof globalValue === 'string' ? globalValue : defaultArchiveDateSeparator;

            text.inputEl.placeholder = `${defaultValue} (default)`;
            text.inputEl.value = value ? (value) : '';

            text.onChange((val) => {
              if (val) {
                this.applySettingsUpdate({
                  'archive-date-separator': {
                    $set: val,
                  },
                });

                return;
              }

              this.applySettingsUpdate({
                $unset: ['archive-date-separator'],
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('archive-date-separator', local);
                textComponent.setValue(
                  typeof globalValue === 'string' ? globalValue : defaultArchiveDateSeparator
                );

                this.applySettingsUpdate({
                  $unset: ['archive-date-separator'],
                });
              });
          });
      });

    new Setting(contentEl).setName(t('Archive date/time format')).then((setting) => {
      setting.addMomentFormat((mf) => {
        setting.descEl.appendChild(
          createFragment((frag) => {
            frag.appendText(t('For more syntax, refer to') + ' ');
            frag.createEl(
              'a',
              {
                text: t('format reference'),
                href: 'https://momentjs.com/docs/#/displaying/format/',
              },
              (a) => {
                a.setAttr('target', '_blank');
              }
            );
            frag.createEl('br');
            frag.appendText(t('Your current syntax looks like this') + ': ');
            mf.setSampleEl(frag.createEl('b', { cls: 'u-pop' }));
            frag.createEl('br');
          })
        );

        const [value, globalValue] = this.getSetting('archive-date-format', local);

        const defaultFormat = 'YYYY-MM-DD HH:mm:ss';

        mf.setPlaceholder(defaultFormat);
        mf.setDefaultFormat(defaultFormat);

        if (value || globalValue) {
          mf.setValue((value || globalValue));
        }

        mf.onChange((newValue) => {
          if (newValue) {
            this.applySettingsUpdate({
              'archive-date-format': {
                $set: newValue,
              },
            });
          } else {
            this.applySettingsUpdate({
              $unset: ['archive-date-format'],
            });
          }
        });
      });
    });

    new Setting(contentEl)
      .setName(t('Calendar: first day of week'))
      .setDesc(t('Override which day is used as the start of the week'))
      .addDropdown((dropdown) => {
        dropdown.addOption('', t('default'));
        dropdown.addOption('0', t('Sunday'));
        dropdown.addOption('1', t('Monday'));
        dropdown.addOption('2', t('Tuesday'));
        dropdown.addOption('3', t('Wednesday'));
        dropdown.addOption('4', t('Thursday'));
        dropdown.addOption('5', t('Friday'));
        dropdown.addOption('6', t('Saturday'));

        const [value, globalValue] = this.getSetting('date-picker-week-start', local);

        dropdown.setValue(value?.toString() || globalValue?.toString() || '');
        dropdown.onChange((value) => {
          if (value) {
            this.applySettingsUpdate({
              'date-picker-week-start': {
                $set: Number(value),
              },
            });
          } else {
            this.applySettingsUpdate({
              $unset: ['date-picker-week-start'],
            });
          }
        });
      });

    contentEl.createEl('br');
    contentEl.createEl('h4', { text: t('Inline Metadata') });

    new Setting(contentEl)
      .setName(t('Inline metadata position'))
      .setDesc(
        t('Controls where the inline metadata (from the Dataview plugin) will be displayed.')
      )
      .then((s) => {
        let input: DropdownComponent;

        s.addDropdown((dropdown) => {
          input = dropdown;

          dropdown.addOption('body', t('Card body'));
          dropdown.addOption('footer', t('Card footer'));
          dropdown.addOption('metadata-table', t('Merge with linked page metadata'));

          const [value, globalValue] = this.getSetting('inline-metadata-position', local);

          dropdown.setValue(
            value?.toString() || globalValue?.toString() || defaultMetadataPosition
          );
          dropdown.onChange((value: 'body' | 'footer' | 'metadata-table') => {
            if (value) {
              this.applySettingsUpdate({
                'inline-metadata-position': {
                  $set: value,
                },
              });
            } else {
              this.applySettingsUpdate({
                $unset: ['inline-metadata-position'],
              });
            }
          });
        }).addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('inline-metadata-position', local);
              input.setValue((globalValue) || defaultMetadataPosition);

              this.applySettingsUpdate({
                $unset: ['inline-metadata-position'],
              });
            });
        });
      });

    new Setting(contentEl)
      .setName(t('Move task data to card footer'))
      .setDesc(
        t(
          "When toggled, task data (from the Tasks plugin) will be displayed in the card's footer instead of the card's body."
        )
      )
      .then((setting) => {
        let toggleComponent: ToggleComponent;

        setting
          .addToggle((toggle) => {
            toggleComponent = toggle;

            const [value, globalValue] = this.getSetting('move-task-metadata', local);

            if (value !== undefined) {
              toggle.setValue(value);
            } else if (globalValue !== undefined) {
              toggle.setValue(globalValue);
            }

            toggle.onChange((newValue) => {
              this.applySettingsUpdate({
                'move-task-metadata': {
                  $set: newValue,
                },
              });
            });
          })
          .addExtraButton((b) => {
            b.setIcon('lucide-rotate-ccw')
              .setTooltip(t('Reset to default'))
              .onClick(() => {
                const [, globalValue] = this.getSetting('move-task-metadata', local);
                toggleComponent.setValue((globalValue) ?? true);

                this.applySettingsUpdate({
                  $unset: ['move-task-metadata'],
                });
              });
          });
      });

    contentEl.createEl('br');
    contentEl.createEl('h4', { text: t('Linked Page Metadata') });
    contentEl.createEl('p', {
      cls: c('metadata-setting-desc'),
      text: t(
        'Display metadata for the first note linked within a card. Specify which metadata keys to display below. An optional label can be provided, and labels can be hidden altogether.'
      ),
    });

    new Setting(contentEl).then((setting) => {
      setting.settingEl.addClass(c('draggable-setting-container'));

      const [value] = this.getSetting('metadata-keys', local);

      const keys: MetadataSetting[] = ((value) || ([] as DataKey[])).map((k) => {
        return {
          ...MetadataSettingTemplate,
          id: generateInstanceId(),
          data: k,
          win: getParentWindow(contentEl),
        };
      });

      renderMetadataSettings(setting.settingEl, contentEl, keys, (keys: MetadataSetting[]) =>
        this.applySettingsUpdate({
          'metadata-keys': {
            $set: keys.map((k) => k.data),
          },
        })
      );

      this.cleanupFns.push(() => {
        if (setting.settingEl) {
          cleanupMetadataSettings(setting.settingEl);
        }
      });
    });

    contentEl.createEl('h4', { text: t('Board Header Buttons') });

    new Setting(contentEl).setName(t('Add a list')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('show-add-list', local);

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            // default
            toggle.setValue(true);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-add-list': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('show-add-list', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-add-list'],
              });
            });
        });
    });

    new Setting(contentEl).setName(t('Archive completed cards')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('show-archive-all', local);

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            // default
            toggle.setValue(true);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-archive-all': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('show-archive-all', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-archive-all'],
              });
            });
        });
    });

    new Setting(contentEl).setName(t('Show archived cards')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('show-archive-toggle', local);

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            toggle.setValue(true);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-archive-toggle': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('show-archive-toggle', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-archive-toggle'],
              });
            });
        });
    });

    new Setting(contentEl).setName(t('Open as markdown')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('show-view-as-markdown', local);

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            // default
            toggle.setValue(true);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-view-as-markdown': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('show-view-as-markdown', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-view-as-markdown'],
              });
            });
        });
    });

    new Setting(contentEl).setName(t('Open board settings')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('show-board-settings', local);

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            // default
            toggle.setValue(true);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-board-settings': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('show-board-settings', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-board-settings'],
              });
            });
        });
    });

    new Setting(contentEl).setName(t('Show/hide all created times')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('show-toggle-all-card-created-times', local);

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            toggle.setValue(true);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-toggle-all-card-created-times': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('show-toggle-all-card-created-times', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-toggle-all-card-created-times'],
              });
            });
        });
    });

    new Setting(contentEl).setName(t('Show/hide all completed times')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting(
            'show-toggle-all-card-completed-times',
            local
          );

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            toggle.setValue(true);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-toggle-all-card-completed-times': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting(
                'show-toggle-all-card-completed-times',
                local
              );
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-toggle-all-card-completed-times'],
              });
            });
        });
    });

    new Setting(contentEl).setName(t('Show/hide all flow buttons')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('show-toggle-all-flow-buttons', local);

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            toggle.setValue(false);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-toggle-all-flow-buttons': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('show-toggle-all-flow-buttons', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-toggle-all-flow-buttons'],
              });
            });
        });
    });

    new Setting(contentEl).setName(t('Show/hide all flow time')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('show-toggle-all-flow-time', local);

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            toggle.setValue(false);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-toggle-all-flow-time': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('show-toggle-all-flow-time', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-toggle-all-flow-time'],
              });
            });
        });
    });

    new Setting(contentEl).setName(t('Search...')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('show-search', local);

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            // default
            toggle.setValue(true);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-search': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('show-search', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-search'],
              });
            });
        });
    });

    new Setting(contentEl).setName(t('Board view')).then((setting) => {
      let toggleComponent: ToggleComponent;

      setting
        .addToggle((toggle) => {
          toggleComponent = toggle;

          const [value, globalValue] = this.getSetting('show-set-view', local);

          if (value !== undefined && value !== null) {
            toggle.setValue(value);
          } else if (globalValue !== undefined && globalValue !== null) {
            toggle.setValue(globalValue);
          } else {
            // default
            toggle.setValue(true);
          }

          toggle.onChange((newValue) => {
            this.applySettingsUpdate({
              'show-set-view': {
                $set: newValue,
              },
            });
          });
        })
        .addExtraButton((b) => {
          b.setIcon('lucide-rotate-ccw')
            .setTooltip(t('Reset to default'))
            .onClick(() => {
              const [, globalValue] = this.getSetting('show-set-view', local);
              toggleComponent.setValue(!!globalValue);

              this.applySettingsUpdate({
                $unset: ['show-set-view'],
              });
            });
        });
    });
  }

  cleanUp() {
    this.win = null;
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
  }
}

export class SettingsModal extends Modal {
  view: KanbanView;
  settingsManager: SettingsManager;

  constructor(view: KanbanView, config: SettingsManagerConfig, settings: KanbanSettings) {
    super(view.app);

    this.view = view;
    this.settingsManager = new SettingsManager(view.plugin, config, settings);
  }

  onOpen() {
    const { contentEl, modalEl } = this;

    modalEl.addClass(c('board-settings-modal'));

    this.settingsManager.constructUI(contentEl, this.view.file.basename, true);
  }

  onClose() {
    const { contentEl } = this;

    this.settingsManager.cleanUp();
    contentEl.empty();
  }
}

export class KanbanSettingsTab extends PluginSettingTab {
  plugin: KanbanPlugin;
  settingsManager: SettingsManager;

  constructor(plugin: KanbanPlugin, config: SettingsManagerConfig) {
    super(plugin.app, plugin);
    this.plugin = plugin;
    this.settingsManager = new SettingsManager(plugin, config, plugin.settings);
  }

  display() {
    const { containerEl } = this;

    containerEl.empty();
    containerEl.addClass(c('board-settings-modal'));

    this.settingsManager.constructUI(containerEl, t('Kanban Plugin'), false);
  }
}
