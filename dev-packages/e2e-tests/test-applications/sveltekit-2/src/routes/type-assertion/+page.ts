export async function load() {
  let x: unknown = 'foo';
  return {
    // this angle bracket type assertion threw an auto instrumentation error
    // see: https://github.com/bugtrack/bugtrack-javascript/issues/9318
    msg: <string>x,
  };
}
