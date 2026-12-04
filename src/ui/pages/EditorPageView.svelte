<script lang="ts">
  /* eslint-disable max-lines */
  import TemplatePicker from "../sections/TemplatePicker.svelte";
  import { slide } from "svelte/transition";
  import { i18n } from "../../lib/i18n";
  import BacklinksPanel from "../sections/BacklinksPanel.svelte";
  import DatabaseManager from "../sections/DatabaseManager.svelte";
  import DatabaseView from "../sections/DatabaseView.svelte";
  import EditorStatusBar from "../sections/EditorStatusBar.svelte";
  import EditorTabs from "../sections/EditorTabs.svelte";
  import EditorToolbar from "../sections/EditorToolbar.svelte";
  import GrammarPolice from "../sections/GrammarPolice.svelte";
  import NoteEditorForm from "../forms/NoteEditorForm.svelte";
  import CommandPalette from "../components/CommandPalette.svelte";
  import DiagramPreview from "../components/DiagramPreview.svelte";
  import PdfExportModal from "../components/PdfExportModal.svelte";
  import SlideDeck from "../components/SlideDeck.svelte";
  import SettingsPanel from "../sections/SettingsPanel.svelte";
  import ModalOverlay from "../components/ModalOverlay.svelte";
  import SpaceSidebar from "../sections/SpaceSidebar.svelte";
  import WelcomeDashboard from "../sections/WelcomeDashboard.svelte";
  import SplitNotePane from "../sections/SplitNotePane.svelte";
  import ReadableView from "../components/ReadableView.svelte";
  import MediaView from "../components/MediaView.svelte";
  import {
    isMediaKind,
    isReadableTab,
    readableTabPath,
    type Readable,
    type ReadableKind,
  } from "../../lib/storage/readables";
  import TilePane from "../sections/TilePane.svelte";
  import { setRatio } from "../../lib/utils/tiling";
  import type { TileNode, TileSplit } from "../../lib/utils/tiling";
  import type { EditorPageActions } from "./editorPageContext";
  import type {
    DiagramPreview as DiagramPreviewData,
  } from "../../lib/utils/diagramPreview";

  export let activePageMeta: any;
  export let activeDiagramPreview: DiagramPreviewData | null;
  export let activeRelativePath: string | null;
  export let appTitle: string;
  export let backlinks: any[];
  export let breadcrumbs: any[];
  export let characters: number;
  export let contents: string;
  export let databases: any[];
  export let databasesOpen: boolean;
  export let editor: HTMLElement | undefined;
  export let fileLabel: string;
  export let grammarChecking: boolean;
  export let grammarDecorations: any[];
  export let grammarError: string;
  export let grammarOpen: boolean;
  export let grammarProfile: any;
  export let grammarReport: any;
  export let isDirty: boolean;
  export let noteTitle: string;
  export let paneSlide: any;
  export let path: string | null;
  export let pdfPreviewOpen: boolean;
  let slidesOpen = false;
  export let settings: any;
  export let settingsOpen: boolean;
  export let spaceMeta: any;
  export let spaceNotes: string[];
  export let spaceRoot: string | null;
  export let statusMessage: string;
  export let wikilinkKey: string;
  export let words: number;
  export let openTabs: string[];
  export let pinnedTabs: string[];
  export let activeTab: string | null;
  export let onSelectTab: (id: string) => void;
  export let onCloseTab: (id: string) => void;
  export let onPinTab: (id: string) => void;
  export let onReorderTabs: (id: string, target: string) => void;
  export let onDetachTab: (id: string) => void = () => {};
  export let tiles: TileNode;
  export let splitTabs: string[] = [];
  export let diagramPreviews: Record<string, DiagramPreviewData> = {};
  export let noteText: (note: string) => string = () => "";
  export let onSplitTab: (id: string) => void = () => {};
  export let onSplitInput: (note: string, text: string) => void = () => {};
  export let onTileDrop: (
    target: string | null,
    zone: { axis: "row" | "column"; side: "start" | "end" } | null,
    id: string,
  ) => void = () => {};
  export let readables: Readable[] = [];
  export let activeReadablePath: string | null = null;
  export let onAddReadables: (
    folder?: string,
    group?: "books" | "media",
  ) => void = () => {};
  export let onOpenReadable: (path: string) => void = () => {};
  export let onRemoveReadable: (path: string) => void = () => {};
  export let onMoveReadable: (
    path: string,
    folder: string,
    siblingOrder?: string[],
  ) => void = () => {};
  export let onPreviewDiagram:
    (preview: DiagramPreviewData) => void | Promise<void>;
  export let explainGrammarIssue: (issue: any) => Promise<string>;
  export let actions: EditorPageActions;

  /** Session-only: locks the open note against edits. */
  let readOnly = false;
  let templates: { name: string; text: string }[] = [];


  /** Images, video and audio play themselves; books go through the reader. */
  const viewerFor = (kind: ReadableKind) =>
    isMediaKind(kind) ? MediaView : ReadableView;

  /** Only the reader takes the GPU setting; the media player has no use for it. */
  const readerProps = (kind: ReadableKind) =>
    isMediaKind(kind) ? {} : { gpu: settings.gpuRendering };

  $: activeReadable =
    readables.find((entry) => entry.path === activeReadablePath) ?? null;
  $: activeDatabaseTabId =
    activeTab?.startsWith("db:") ? activeTab.slice(3) : null;

</script>

<svelte:window
  onbeforeunload={() => void actions.flushNoteSave()}
  onpointermove={(event) => actions.handleResize(event)}
  onpointerup={() => actions.stopResize()}
/>
<main
  class="ms-islands grid h-screen overflow-hidden bg-canvas text-stone-900 dark:bg-canvas dark:text-stone-100"
  style="grid-template-rows: auto minmax(0, 1fr) auto; grid-template-columns: minmax(0, 1fr);"
>
  <EditorToolbar
    title={appTitle}
    {fileLabel}
    {breadcrumbs}
    {isDirty}
    spacePaneOpen={settings.spacePaneOpen}
    grammarEnabled={settings.features.grammarPolice}
    databasesEnabled={settings.features.databases}
    backlinksAvailable={Boolean(backlinks.length) && !activeDatabaseTabId &&
      !activeDiagramPreview}
    backlinksOpen={settings.backlinksPaneOpen}
    backlinksCount={backlinks.length}
    {readOnly}
    onToggleReadOnly={() => (readOnly = !readOnly)}
    windowButtons={settings.features.windowControls
      ? settings.appearance.windowButtons
      : "native"}
    onSelectBreadcrumb={(relativePath) =>
      actions.runWithStatus(() => actions.selectSpaceNote(relativePath))}
    onToggleSpacePane={actions.toggleSpacePane}
    onToggleBacklinks={() =>
      (settings = {
        ...settings,
        backlinksPaneOpen: !settings.backlinksPaneOpen,
      })}
    onToggleSettings={() => (settingsOpen = !settingsOpen)}
    onToggleDatabases={() =>
      void (databasesOpen = settings.features.databases && !databasesOpen)}
    {spaceRoot}
    {spaceNotes}
    {actions}
    onToggleGrammar={actions.toggleGrammar}
    onExportPdf={path && !activeDiagramPreview
      ? () => (pdfPreviewOpen = true)
      : null}
    onPresentSlides={settings.features.slides && path && !activeDiagramPreview
      ? () => (slidesOpen = true)
      : null}
  />
  <div class="ms-islands-row flex min-h-0 min-w-0">
    {#if settings.spacePaneOpen}
      <div class="flex min-h-0 shrink-0" transition:slide={paneSlide}>
        <SpaceSidebar
          width={settings.spacePaneWidth}
          root={spaceRoot}
          notes={spaceNotes}
          meta={spaceMeta}
          activePath={activeRelativePath}
          openPaths={openTabs}
          readables={settings.features.readables ? readables : null}
          activeReadablePath={activeReadablePath}
          onAddReadables={onAddReadables}
          onOpenReadable={onOpenReadable}
          onRemoveReadable={onRemoveReadable}
          onMoveReadable={onMoveReadable}
          onDetach={onDetachTab}
          onChooseSpace={() => actions.runWithStatus(actions.chooseSpace)}
          onRefresh={() => actions.runWithStatus(actions.refreshSpace)}
          onSelect={(relativePath) =>
            actions.runWithStatus(() =>
              actions.selectSpaceNote(relativePath),
            )}
          onCreate={(parentPath, name, folder) =>
            actions.runWithStatus(() =>
              actions.createSpaceNote(parentPath, name, folder),
            )}
          onRename={(relativePath, name) =>
            actions.runWithStatus(() =>
              actions.renameSpaceEntry(relativePath, name),
            )}
          onDelete={(relativePath) =>
            actions.runWithStatus(() =>
              actions.deleteSpaceEntry(relativePath),
            )}
          onConvertToFolder={(notePath) =>
            actions.runWithStatus(() =>
              actions.convertNoteToFolder(notePath),
            )}
          onConvertToNote={(folderPath) =>
            actions.runWithStatus(() =>
              actions.convertFolderToNote(folderPath),
            )}
          onMergeNotes={(folderPath) =>
            actions.runWithStatus(() => actions.mergeFolderNotes(folderPath))
          }
          onMove={(relativePath, destFolder, siblingOrder) =>
            actions.runWithStatus(() =>
              actions.moveSpaceEntry(relativePath, destFolder, siblingOrder),
            )}
        />
        <button
          type="button"
          class="z-10 w-1.5 shrink-0 cursor-col-resize bg-transparent transition-colors hover:bg-emerald-600/20 focus-visible:bg-emerald-600/20 focus-visible:outline-none"
          aria-label={$i18n.t("sidebar.resize")}
          title={$i18n.t("sidebar.resize")}
          onpointerdown={(event) => actions.startResize(event, "space")}
          onkeydown={(event) => actions.resizeWithKeyboard(event, "space")}
        ></button>
      </div>
    {/if}
    <div class="ms-island flex min-w-0 flex-1 flex-col">
      <EditorTabs
        tabs={openTabs}
        pinned={pinnedTabs}
        {activeTab}
        meta={spaceMeta}
        {databases}
        onSelect={onSelectTab}
        onClose={onCloseTab}
        onPin={onPinTab}
        onReorder={onReorderTabs}
        onDetach={onDetachTab}
        {splitTabs}
        onSplit={onSplitTab}
      />
      <TilePane
        node={tiles}
        {pane}
        onRatio={(split: TileSplit, ratio: number) =>
          (tiles = setRatio(tiles, split, ratio))}
        onDrop={onTileDrop}
      />
    </div>
    {#if backlinks.length && !activeDatabaseTabId && !activeDiagramPreview}
      {#if settings.backlinksPaneOpen}
        <div class="flex min-h-0 shrink-0" transition:slide={paneSlide}>
          <button
            type="button"
            class="z-10 w-1.5 shrink-0 cursor-col-resize bg-transparent transition-colors hover:bg-emerald-600/20 focus-visible:bg-emerald-600/20 focus-visible:outline-none"
            aria-label={$i18n.t("backlinks.resize")}
            title={$i18n.t("backlinks.resize")}
            onpointerdown={(event) => actions.startResize(event, "backlinks")}
            onkeydown={(event) => actions.resizeWithKeyboard(event, "backlinks")}
          ></button>
          <div
            class="ms-island flex min-h-0 shrink-0 border-l border-stone-200/70 bg-sidebar dark:border-stone-800"
            style={`width: ${settings.backlinksPaneWidth}px`}
          >
            <BacklinksPanel
              {backlinks}
              onSelect={(relativePath) =>
                actions.runWithStatus(() =>
                  actions.selectSpaceNote(relativePath),
                )}
              onClose={() =>
                (settings = {
                  ...settings,
                  backlinksPaneOpen: false,
                })}
              className="h-full w-full overflow-y-auto px-5 py-6"
            />
          </div>
        </div>
      {:else}
        <button
          type="button"
          class="ms-island flex w-9 shrink-0 items-center justify-center border-l border-stone-200/70 bg-sidebar text-xs font-semibold tracking-wide text-stone-500 uppercase transition-colors hover:bg-emerald-50/70 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600/25 dark:border-stone-800 dark:text-stone-400 dark:hover:bg-emerald-950/20 dark:hover:text-emerald-300"
          title={$i18n.t("toolbar.showBacklinks")}
          aria-label={$i18n.t("toolbar.showBacklinks")}
          onclick={() => (settings = { ...settings, backlinksPaneOpen: true })}
          transition:slide={paneSlide}
        >
          <span class="rotate-90 whitespace-nowrap"
            >{$i18n.t("backlinks.title")} {backlinks.length}</span
          >
        </button>
      {/if}
    {/if}
    {#if settings.features.grammarPolice && grammarOpen &&
      !activeDatabaseTabId && !activeDiagramPreview}
      <div
        class="ms-island ms-island-gap flex min-h-0"
        transition:slide={paneSlide}
      >
        <GrammarPolice
          report={grammarReport}
          checking={grammarChecking}
          error={grammarError}
          canCheck={Boolean(path) && Boolean(contents.trim())}
          mode={settings.grammarMode}
          onModeChange={actions.setGrammarMode}
          onCheck={actions.runGrammarCheck}
          onApply={actions.applyGrammarIssue}
          onDismiss={actions.dismissGrammarIssue}
          onExplain={explainGrammarIssue}
          profile={grammarProfile}
          onProfileChange={actions.updateGrammarProfile}
          {words}
          onClose={() => (grammarOpen = false)}
        />
      </div>
    {/if}
    {#if settings.features.databases && databasesOpen}
      <ModalOverlay onClose={() => (databasesOpen = false)}>
          <DatabaseManager
            {databases}
            activeDatabaseId={activeDatabaseTabId}
            onSelect={(id) =>
              actions.runWithStatus(() => actions.selectDatabase(id))}
            onCreate={(name) =>
              actions.runWithStatus(() => actions.createSpaceDatabase(name))}
            onDelete={(id) =>
              actions.runWithStatus(() => actions.deleteSpaceDatabase(id))}
            onClose={() => (databasesOpen = false)}
          />
      </ModalOverlay>
    {/if}
    {#if settingsOpen}
      <ModalOverlay onClose={() => (settingsOpen = false)}>
          <SettingsPanel
            {settings}
            root={settings.features.databases ? spaceRoot : null}
            onClose={() => (settingsOpen = false)}
            onReset={actions.resetSettings}
            onChange={actions.updateSettings}
          />
      </ModalOverlay>
    {/if}
  </div>
  <EditorStatusBar {statusMessage} {words} {characters} />
</main>

{#snippet mainPane()}
  <div class="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {#if !activeTab}
          <WelcomeDashboard
            root={spaceRoot}
            notes={spaceNotes}
            meta={spaceMeta}
            onNewNote={(text, folder = "", title = $i18n.t("welcome.untitled")) =>
              actions.runWithStatus(() =>
                actions.createSpaceNote(folder, title, false, text),
              )}
            onChooseSpace={() => actions.runWithStatus(actions.chooseSpace)}
            onOpenNote={(relativePath) =>
              actions.runWithStatus(() =>
                actions.selectSpaceNote(relativePath),
              )}
          />
        {:else if activeDiagramPreview}
          <DiagramPreview preview={activeDiagramPreview} />
        {:else if settings.features.readables && activeReadable}
          <svelte:component
            this={viewerFor(activeReadable.kind)}
            path={activeReadable.path}
            kind={activeReadable.kind}
            name={activeReadable.name}
            {...readerProps(activeReadable.kind)}
          />
        {:else if settings.features.databases && activeDatabaseTabId &&
          spaceRoot}
          <DatabaseView
            root={spaceRoot}
            databaseId={activeDatabaseTabId}
            databaseOptions={databases}
            onStatus={(message) => (statusMessage = message)}
            onRenamed={(name) =>
              (databases = databases.map((entry) =>
                entry.id === activeDatabaseTabId ? { ...entry, name } : entry,
              ))}
          />
        {:else}
          <TemplatePicker
            root={spaceRoot} note={activeRelativePath} title={noteTitle}
            bind:contents
            bind:templates
            onPick={actions.updateNote}
          />
          <NoteEditorForm
            bind:contents
            bind:editor
            editorWidth={settings.editorWidth}
            textSize={settings.textSize}
            spellcheck={settings.spellcheck}
            slashCommands={settings.slashCommands}
            fancyTableEditor={settings.features.fancyTableEditor}
            callouts={settings.features.callouts}
            calloutDefinitions={settings.callouts}
            highlightColors={settings.highlightPalette}
            drawings={settings.features.drawings}
            diagrams={settings.features.diagrams}
            inlineEmbeds={settings.appearance.embedEditing === "inline"}
            quizzes={settings.features.quizzes}
            codeExecution={settings.features.codeExecution}
            plantuml={settings.features.plantuml}
            plantumlSettings={settings.plantuml}
            mermaid={settings.features.mermaid}
            youtube={settings.features.youtube}
            spotify={settings.features.spotify}
            mermaidSettings={settings.mermaid}
            runSession={path ?? ""}
            runner={settings.runner}
            lsp={settings.features.lsp}
            lspSettings={settings.lsp}
            editable={Boolean(path) && !readOnly}
            {noteTitle}
            pageMeta={activePageMeta}
            showPageTitle={settings.showPageTitle}
            placeholder={spaceRoot
              ? $i18n.t("app.selectOrCreateNote")
              : $i18n.t("app.chooseSpaceFromSidebar")}
            onInput={actions.updateNote}
            onIconChange={(icon) =>
              actions.runWithStatus(() => actions.updateActiveIcon(icon))}
            onCoverChange={(cover) =>
              actions.runWithStatus(() => actions.updateActiveCover(cover))}
            onCoverPositionChange={(position) =>
              actions.runWithStatus(() =>
                actions.updateActiveCoverPosition(position),
              )}
            onPickCover={() => actions.runWithStatus(actions.pickActiveCover)}
            onTitleChange={activeRelativePath && !readOnly
              ? (name) =>
                  actions.runWithStatus(() =>
                    actions.renameSpaceEntry(activeRelativePath ?? "", name),
                  )
              : null}
            onAssets={(source) =>
              actions.storeAssets(source).catch((error) => {
                statusMessage =
                  error instanceof Error ? error.message : String(error);
                return "";
              })}
            onPickAssets={() =>
              actions.pickAssets().catch((error) => {
                statusMessage =
                  error instanceof Error ? error.message : String(error);
                return "";
              })}
            onGenerate={actions.generateFromPrompt}
            onWikilink={(target) =>
              actions.runWithStatus(() => actions.openWikilink(target))}
            resolveWikilink={actions.resolveActiveWikilink}
            renderWikilinkEmbed={actions.renderActiveWikilinkEmbed}
            databaseRoot={settings.features.databases ? (spaceRoot ?? "") : ""}
            databaseOptions={databases}
            {templates}
            onOpenDatabase={(id) =>
              actions.runWithStatus(() => actions.selectDatabase(id))}
            {onPreviewDiagram}
            onStatus={(message) => (statusMessage = message)}
            {wikilinkKey}
            decorations={settings.features.grammarPolice && grammarOpen
              ? grammarDecorations
              : []}
            resolveAsset={actions.resolveAsset}
          />
        {/if}
  </div>
{/snippet}

{#snippet pane(id: string | null)}
  {#if id === null}
    {@render mainPane()}
  {:else if diagramPreviews[id]}
    <div class="relative min-h-0 min-w-0 flex-1">
      <DiagramPreview preview={diagramPreviews[id]} />
    </div>
  {:else if isReadableTab(id)}
    <div class="relative flex min-h-0 min-w-0 flex-1">
      {#if settings.features.readables}
        {@const readable = readables.find(
          (entry) => entry.path === readableTabPath(id),
        )}
        {#if readable}
          <svelte:component
            this={viewerFor(readable.kind)}
            path={readable.path}
            kind={readable.kind}
            name={readable.name}
            {...readerProps(readable.kind)}
          />
        {/if}
      {/if}
    </div>
  {:else if id.startsWith("db:")}
    <div class="relative min-h-0 min-w-0 flex-1">
      {#if settings.features.databases && spaceRoot}
        <DatabaseView
          root={spaceRoot}
          databaseId={id.slice(3)}
          databaseOptions={databases}
          onStatus={(message) => (statusMessage = message)}
          onRenamed={(name) =>
            (databases = databases.map((entry) =>
              entry.id === id.slice(3) ? { ...entry, name } : entry,
            ))}
        />
      {/if}
    </div>
  {:else}
    <SplitNotePane
      note={id}
      text={noteText(id)}
      {settings}
      {spaceMeta}
      {spaceRoot}
      {databases}
      {readOnly}
      {actions}
      onInput={onSplitInput}
      onStatus={(message) => (statusMessage = message)}
    />
  {/if}
{/snippet}

<CommandPalette
  {actions}
  {contents}
  {databases}
  {editor}
  {path}
  {settings}
  {spaceNotes}
  root={spaceRoot}
  bind:settingsOpen
  bind:pdfPreviewOpen
  bind:slidesOpen
  toggleReadOnly={() => (readOnly = !readOnly)}
/>
{#if slidesOpen}
  <SlideDeck
    source={(editor?.closest(".ms-editor-frame") as HTMLElement | null) ??
      undefined}
    root={spaceRoot}
    shell={settings.slides.shell}
    imported={settings.slides.imported}
    onClose={() => (slidesOpen = false)}
  />
{/if}
{#if pdfPreviewOpen}
  <PdfExportModal
    source={(editor?.closest(".ms-editor-frame") as HTMLElement | null) ??
      undefined}
    title={noteTitle}
    onStatus={(message) => (statusMessage = message)}
    onClose={() => (pdfPreviewOpen = false)}
  />
{/if}
