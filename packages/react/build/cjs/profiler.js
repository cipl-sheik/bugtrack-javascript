const require_runtime = require("./_virtual/_rolldown/runtime.js");
let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let react = require("react");
const require_hoist_non_react_statics = require("./hoist-non-react-statics.js");
react = require_runtime.__toESM(react);
// src/profiler.tsx
const UNKNOWN_COMPONENT = "unknown";
/**
* The Profiler component leverages BugTrack's Tracing integration to generate
* spans based on component lifecycles.
*/
var Profiler = class extends react.Component {
	constructor(props) {
		super(props);
		const { name, disabled = false } = this.props;
		if (disabled) return;
		const client = (0, _bugtrack_browser.getClient)();
		const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
		const description = `<${name}>`;
		const componentName = name === "unknown" ? void 0 : name;
		this._mountSpan = (0, _bugtrack_browser.startInactiveSpan)({
			name: hasSpanStreaming ? componentName || _bugtrack_core.UI_MOUNT_SPAN_NAME_FALLBACK : description,
			onlyIfParent: true,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.UI_MOUNT,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.react.profiler",
				[_bugtrack_conventions_attributes.UI_COMPONENT_NAME]: componentName || void 0,
				...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
			}
		});
	}
	componentDidMount() {
		if (this._mountSpan) this._mountSpan.end();
	}
	shouldComponentUpdate({ updateProps, includeUpdates = true }) {
		if (includeUpdates && this._mountSpan && updateProps !== this.props.updateProps) {
			const changedProps = Object.keys(updateProps).filter((k) => updateProps[k] !== this.props.updateProps[k]);
			if (changedProps.length > 0) {
				const now = (0, _bugtrack_core.timestampInSeconds)();
				this._updateSpan = (0, _bugtrack_core.withActiveSpan)(this._mountSpan, () => {
					const client = (0, _bugtrack_browser.getClient)();
					const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
					const description = `<${this.props.name}>`;
					const componentName = this.props.name === "unknown" ? void 0 : this.props.name;
					return (0, _bugtrack_browser.startInactiveSpan)({
						name: hasSpanStreaming ? componentName || _bugtrack_core.UI_UPDATE_SPAN_NAME_FALLBACK : description,
						onlyIfParent: true,
						startTime: now,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.UI_UPDATE,
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.react.profiler",
							[_bugtrack_conventions_attributes.UI_COMPONENT_NAME]: componentName || void 0,
							"ui.react.changed_props": changedProps,
							...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
						}
					});
				});
			}
		}
		return true;
	}
	componentDidUpdate() {
		if (this._updateSpan) {
			this._updateSpan.end();
			this._updateSpan = void 0;
		}
	}
	componentWillUnmount() {
		const endTimestamp = (0, _bugtrack_core.timestampInSeconds)();
		const { name, includeRender = true } = this.props;
		if (this._mountSpan && includeRender) {
			const startTime = (0, _bugtrack_core.spanToJSON)(this._mountSpan).end_timestamp;
			(0, _bugtrack_core.withActiveSpan)(this._mountSpan, () => {
				const client = (0, _bugtrack_browser.getClient)();
				const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
				const description = `<${name}>`;
				const componentName = name === "unknown" ? void 0 : name;
				const renderSpan = (0, _bugtrack_browser.startInactiveSpan)({
					onlyIfParent: true,
					name: hasSpanStreaming ? componentName || _bugtrack_core.UI_RENDER_SPAN_NAME_FALLBACK : description,
					startTime,
					attributes: {
						[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.UI_RENDER,
						[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.react.profiler",
						[_bugtrack_conventions_attributes.UI_COMPONENT_NAME]: componentName || void 0,
						...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
					}
				});
				if (renderSpan) renderSpan.end(endTimestamp);
			});
		}
	}
	render() {
		return this.props.children;
	}
};
Object.assign(Profiler, { defaultProps: {
	disabled: false,
	includeRender: true,
	includeUpdates: true
} });
/**
* withProfiler is a higher order component that wraps a
* component in a {@link Profiler} component. It is recommended that
* the higher order component be used over the regular {@link Profiler} component.
*
* @param WrappedComponent component that is wrapped by Profiler
* @param options the {@link ProfilerProps} you can pass into the Profiler
*/
function withProfiler(WrappedComponent, options) {
	const componentDisplayName = options?.name || WrappedComponent.displayName || WrappedComponent.name || "unknown";
	const Wrapped = (props) => /* @__PURE__ */ react.createElement(Profiler, {
		...options,
		name: componentDisplayName,
		updateProps: props
	}, /* @__PURE__ */ react.createElement(WrappedComponent, props));
	Wrapped.displayName = `profiler(${componentDisplayName})`;
	require_hoist_non_react_statics.hoistNonReactStatics(Wrapped, WrappedComponent);
	return Wrapped;
}
/**
*
* `useProfiler` is a React hook that profiles a React component.
*
* @param name displayName of component being profiled
*/
function useProfiler(name, options = {
	disabled: false,
	hasRenderSpan: true
}) {
	const [mountSpan] = react.useState(() => {
		if (options?.disabled) return;
		const client = (0, _bugtrack_browser.getClient)();
		const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
		const description = `<${name}>`;
		const componentName = name === "unknown" ? void 0 : name;
		return (0, _bugtrack_browser.startInactiveSpan)({
			name: hasSpanStreaming ? componentName || _bugtrack_core.UI_MOUNT_SPAN_NAME_FALLBACK : description,
			onlyIfParent: true,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.UI_MOUNT,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.react.profiler",
				[_bugtrack_conventions_attributes.UI_COMPONENT_NAME]: componentName || void 0,
				...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
			}
		});
	});
	react.useEffect(() => {
		if (mountSpan) mountSpan.end();
		return () => {
			if (mountSpan && options.hasRenderSpan) {
				const startTime = (0, _bugtrack_core.spanToJSON)(mountSpan).end_timestamp;
				const endTimestamp = (0, _bugtrack_core.timestampInSeconds)();
				const client = (0, _bugtrack_browser.getClient)();
				const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
				const description = `<${name}>`;
				const componentName = name === "unknown" ? void 0 : name;
				const renderSpan = (0, _bugtrack_browser.startInactiveSpan)({
					name: hasSpanStreaming ? componentName || _bugtrack_core.UI_RENDER_SPAN_NAME_FALLBACK : description,
					onlyIfParent: true,
					startTime,
					attributes: {
						[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.UI_RENDER,
						[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.react.profiler",
						[_bugtrack_conventions_attributes.UI_COMPONENT_NAME]: componentName || void 0,
						...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
					}
				});
				if (renderSpan) renderSpan.end(endTimestamp);
			}
		};
	}, []);
}
exports.Profiler = Profiler;
exports.UNKNOWN_COMPONENT = UNKNOWN_COMPONENT;
exports.useProfiler = useProfiler;
exports.withProfiler = withProfiler;

//# sourceMappingURL=profiler.js.map