// Tauri v2 updater logic
// Checks for updates, shows progress, and relaunches the app

document.addEventListener('DOMContentLoaded', () => {
  const updateBtn = document.querySelector('button[aria-label="Check for update"]');

  if (!updateBtn) return;

  // Check for updates when button is clicked
  updateBtn.addEventListener('click', async () => {
    try {
      // Disable button during check
      updateBtn.disabled = true;
      updateBtn.textContent = 'Checking...';

      const result = await window.__TAURI__.updater.check();

      if (result && result.isUpdateAvailable) {
        // Show progress and download
        await handleUpdateAvailable(result);
      } else {
        updateBtn.textContent = 'Update';
        updateBtn.disabled = false;
        // Optionally show "No update available" message
      }
    } catch (error) {
      console.error('Update check failed:', error);
      updateBtn.textContent = 'Update';
      updateBtn.disabled = false;
    }
  });
});

/**
 * Handle update available: show progress, download, and relaunch
 * @param {Object} result - The updater check result
 */
async function handleUpdateAvailable(result) {
  const { download } = result;

  if (!download || !download.url) {
    console.error('No download URL available');
    return;
  }

  try {
    // Start download with progress tracking
    const downloadPromise = window.__TAURI__.updater.startDownload();

    downloadPromise.then((downloadResult) => {
      if (downloadResult.status === 'completed') {
        // Download complete, prompt to restart
        showUpdateComplete();
      } else if (downloadResult.status === 'progress') {
        // Update progress UI - could show a progress bar
        console.log('Download progress:', downloadResult.transferred, '/', downloadResult.total);
      }
    }).catch((err) => {
      console.error('Download failed:', err);
      // Re-enable button on failure
      const updateBtn = document.querySelector('button[aria-label="Check for update"]');
      if (updateBtn) {
        updateBtn.disabled = false;
        updateBtn.textContent = 'Update';
      }
    });
  } catch (error) {
    console.error('Start download error:', error);
    const updateBtn = document.querySelector('button[aria-label="Check for update"]');
    if (updateBtn) {
      updateBtn.disabled = false;
      updateBtn.textContent = 'Update';
    }
  }
}

/**
 * Show update complete dialog and relaunch the app
 */
function showUpdateComplete() {
  // In a real app, you'd show a proper confirmation dialog
  // For now, just reload and let Tauri handle the relaunch
  window.__TAURI__.updater.downloadAndInstall().then(() => {
    // This will restart the app with the new version
    window.__TAURI__.updater.restart();
  }).catch((error) => {
    console.error('Failed to restart:', error);
    // Fallback: just reload the page
    window.location.reload();
  });
}

// Also listen for update events from the Rust side
if (window.__TAURI__) {
  window.addEventListener('tauri:updater-check', (event) => {
    const { result } = event.detail;
    console.log('Update check result:', result);
    // Could update UI here based on check results
  });

  window.addEventListener('tauri:updater-download', (event) => {
    const { progress } = event.detail;
    console.log('Download progress:', progress);
  });
}