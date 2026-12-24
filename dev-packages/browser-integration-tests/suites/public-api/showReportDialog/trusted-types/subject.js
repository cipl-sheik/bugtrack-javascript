window._reportDialogLoaded = false;
BugTrack.showReportDialog({
  eventId: 'test_id',
  onLoad: () => {
    window._reportDialogLoaded = true;
  },
});
