import { useMemo } from 'react'
import './App.css'
import { DropZone } from './components/DropZone'
import { FeedbackBadge } from './components/FeedbackBadge'
import { LoadingIndicator } from './components/LoadingIndicator'
import { MetadataPanel } from './components/MetadataPanel'
import { Preview } from './components/Preview'
import { FIELD_GROUPS, PREVIEW_UNAVAILABLE_TEXT } from './constants'
import { useAlwaysOnTop } from './hooks/useAlwaysOnTop'
import { useArkeFollow } from './hooks/useArkeFollow'
import { useDragDrop } from './hooks/useDragDrop'
import { useFeedback } from './hooks/useFeedback'
import { useFolderListing } from './hooks/useFolderListing'
import { useImageLoader } from './hooks/useImageLoader'
import { useImagePrefetch } from './hooks/useImagePrefetch'
import { useKeyboardNavigation } from './hooks/useKeyboardNavigation'
import { useLaunchAtLogin } from './hooks/useLaunchAtLogin'
import { useOpenPath } from './hooks/useOpenPath'
import { useOpenWith } from './hooks/useOpenWith'
import { useSelectedFields } from './hooks/useSelectedFields'
import { useStayInTray } from './hooks/useStayInTray'
import { useToggleShortcut } from './hooks/useToggleShortcut'
import { useWindowBounds } from './hooks/useWindowBounds'
import { useWindowsExplorerFollow } from './hooks/useWindowsExplorerFollow'
import { basename } from './lib/files'
import { getDisplayFields, shouldSuggestSaveNode } from './lib/metadata'
import { useWheelNavigation } from './lib/wheelNavigation'

function App() {
	const { feedback, showFeedback } = useFeedback()
	const { selectedKeys, handleToggleField } = useSelectedFields()
	const { alwaysOnTop, handleToggleAlwaysOnTop } = useAlwaysOnTop(showFeedback)
	const { stayInTray, handleToggleStayInTray } = useStayInTray(showFeedback)
	const { launchAtLogin, handleToggleLaunchAtLogin } =
		useLaunchAtLogin(showFeedback)
	const {
		toggleShortcut,
		shortcut,
		handleToggleShortcut,
		handleChangeShortcut,
	} = useToggleShortcut(showFeedback)
	const {
		currentPath,
		previousPath,
		nextPath,
		position,
		reloadToken,
		navigate,
		selectDroppedFile,
		clearSelection,
	} = useFolderListing()
	const { rememberWindowBounds, handleToggleRememberWindowBounds } =
		useWindowBounds(stayInTray, clearSelection)
	const openPath = useOpenPath(selectDroppedFile, showFeedback)
	const { followArke, handleToggleFollowArke } = useArkeFollow(
		openPath,
		showFeedback,
	)
	const { followWindowsExplorer, handleToggleFollowWindowsExplorer } =
		useWindowsExplorerFollow(openPath, showFeedback)
	const {
		filePath,
		previewUrl,
		imageBytes,
		metadata,
		error,
		loading,
		metadataLoading,
	} = useImageLoader(currentPath, reloadToken)

	useImagePrefetch(currentPath, previousPath, nextPath)
	useDragDrop(openPath)
	useOpenWith(openPath, currentPath)
	useKeyboardNavigation(navigate)
	const handlePreviewWheel = useWheelNavigation(navigate)

	const displayFields = useMemo(
		() => (metadata ? getDisplayFields(metadata, selectedKeys) : []),
		[metadata, selectedKeys],
	)
	const settings = {
		alwaysOnTop,
		onToggleAlwaysOnTop: handleToggleAlwaysOnTop,
		stayInTray,
		onToggleStayInTray: handleToggleStayInTray,
		launchAtLogin,
		onToggleLaunchAtLogin: handleToggleLaunchAtLogin,
		toggleShortcut,
		onToggleShortcut: handleToggleShortcut,
		shortcut,
		onChangeShortcut: handleChangeShortcut,
		followArke,
		onToggleFollowArke: handleToggleFollowArke,
		followWindowsExplorer,
		onToggleFollowWindowsExplorer: handleToggleFollowWindowsExplorer,
		rememberWindowBounds,
		onToggleRememberWindowBounds: handleToggleRememberWindowBounds,
	}

	return (
		<div className="app">
			<main className="preview-area" onWheel={handlePreviewWheel}>
				{previewUrl ? (
					<Preview
						url={previewUrl}
						filename={filePath ? basename(filePath) : ''}
					/>
				) : loading ? (
					<LoadingIndicator />
				) : filePath ? (
					<p className="preview-fallback">{PREVIEW_UNAVAILABLE_TEXT}</p>
				) : (
					<DropZone />
				)}
			</main>
			<MetadataPanel
				fields={displayFields}
				fieldGroups={FIELD_GROUPS}
				selectedKeys={selectedKeys}
				onToggleField={handleToggleField}
				settings={settings}
				onNavigate={navigate}
				onFeedback={showFeedback}
				filePath={filePath}
				imageBytes={imageBytes}
				metadata={metadata}
				error={error}
				busy={loading || metadataLoading}
				position={position}
				showSaveHint={shouldSuggestSaveNode(metadata)}
			/>
			<FeedbackBadge feedback={feedback} />
		</div>
	)
}

export default App
