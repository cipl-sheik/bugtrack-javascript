let _bugtrack_feedback = require("@bugtrack/feedback");
const require_lazyLoadIntegration = require("./utils/lazyLoadIntegration.js");
// src/feedbackAsync.ts
/**
* An integration to add user feedback to your application,
* while loading most of the code lazily only when it's needed.
*/
const feedbackAsyncIntegration = (0, _bugtrack_feedback.buildFeedbackIntegration)({ lazyLoadIntegration: require_lazyLoadIntegration.lazyLoadIntegration });
exports.feedbackAsyncIntegration = feedbackAsyncIntegration;

//# sourceMappingURL=feedbackAsync.js.map