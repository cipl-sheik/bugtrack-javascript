let _bugtrack_feedback = require("@bugtrack/feedback");
// src/feedbackSync.ts
/** Add a widget to capture user feedback to your application. */
const feedbackSyncIntegration = (0, _bugtrack_feedback.buildFeedbackIntegration)({
	getModalIntegration: () => _bugtrack_feedback.feedbackModalIntegration,
	getScreenshotIntegration: () => _bugtrack_feedback.feedbackScreenshotIntegration
});
exports.feedbackSyncIntegration = feedbackSyncIntegration;

//# sourceMappingURL=feedbackSync.js.map