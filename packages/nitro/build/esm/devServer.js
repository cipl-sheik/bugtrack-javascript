// src/devServer.ts
let isDevServer = false;
/**
* Marks this process as the dev server, which passes each request on to Nitro in a worker that traces it.
*/
function setIsNitroDevServer() {
	isDevServer = true;
}
/**
* Whether this process is the dev server, see {@link setIsNitroDevServer}.
*/
function isNitroDevServer() {
	return isDevServer;
}
export { isNitroDevServer, setIsNitroDevServer };

//# sourceMappingURL=devServer.js.map