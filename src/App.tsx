import './App.css'
import { DropZone } from './components/DropZone'
import { FeedbackBadge } from './components/FeedbackBadge'
import { MetadataPanel } from './components/MetadataPanel'
import { Preview } from './components/Preview'
import {
	FIELD_GROUPS,
	LOADING_TEXT,
	PREVIEW_UNAVAILABLE_TEXT,
} from './constants'
import { useAlwaysOnTop } from './hooks/useAlwaysOnTop'
import { useArkeFollow } from './hooks/useArkeFollow'
import { useDragDrop } from './hooks/useDragDrop'
import { useFeedback } from './hooks/useFeedback'
import { useFolderListing } from './hooks/useFolderListing'
import { useImageLoader } from './hooks/useImageLoader'
import { useImagePrefetch } from './hooks/useImagePrefetch'
import { useKeyboardNavigation } from './hooks/useKeyboardNavigation'
import { useOpenPath } from './hooks/useOpenPath'
import { useOpenWith } from './hooks/useOpenWith'
import { useSelectedFields } from './hooks/useSelectedFields'
import { useWindowBounds } from './hooks/useWindowBounds'
import { useWindowsExplorerFollow } from './hooks/useWindowsExplorerFollow'
import { basename } from './lib/files'
import { getDisplayFields, shouldSuggestSaveNode } from './lib/metadata'
import { useWheelNavigation } from './lib/wheelNavigation'

function App() {
	const { feedback, showFeedback } = useFeedback()
	const { selectedKeys, handleToggleField } = useSelectedFields()
	const { alwaysOnTop, handleToggleAlwaysOnTop } = useAlwaysOnTop(showFeedback)
	const { rememberWindowBounds, handleToggleRememberWindowBounds } =
		useWindowBounds()
	const {
		currentPath,
		previousPath,
		nextPath,
		position,
		navigate,
		selectDroppedFile,
	} = useFolderListing()
	const openPath = useOpenPath(selectDroppedFile, showFeedback)
	const { followArke, handleToggleFollowArke } = useArkeFollow(openPath)
	const { followWindowsExplorer, handleToggleFollowWindowsExplorer } =
		useWindowsExplorerFollow(openPath)
	const {
		filePath,
		previewUrl,
		imageBytes,
		metadata,
		error,
		loading,
		metadataLoading,
	} = useImageLoader(currentPath)

	useImagePrefetch(currentPath, previousPath, nextPath)
	useDragDrop(openPath)
	useOpenWith(openPath)
	useKeyboardNavigation(navigate)
	const handlePreviewWheel = useWheelNavigation(navigate)

	const displayFields = metadata ? getDisplayFields(metadata, selectedKeys) : []

	return (
		<div className="app">
			<main className="preview-area" onWheel={handlePreviewWheel}>
				{previewUrl ? (
					<Preview
						url={previewUrl}
						filename={filePath ? basename(filePath) : ''}
					/>
				) : loading ? (
					<p className="preview-fallback">{LOADING_TEXT}</p>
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
				alwaysOnTop={alwaysOnTop}
				onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
				followArke={followArke}
				onToggleFollowArke={handleToggleFollowArke}
				followWindowsExplorer={followWindowsExplorer}
				onToggleFollowWindowsExplorer={handleToggleFollowWindowsExplorer}
				rememberWindowBounds={rememberWindowBounds}
				onToggleRememberWindowBounds={handleToggleRememberWindowBounds}
				onNavigate={navigate}
				onFeedback={showFeedback}
				filePath={filePath}
				imageBytes={imageBytes}
				metadata={metadata}
				error={error}
				loading={loading || metadataLoading}
				position={position}
				showSaveHint={shouldSuggestSaveNode(metadata)}
			/>
			<FeedbackBadge feedback={feedback} />
		</div>
	)
}

export default App
