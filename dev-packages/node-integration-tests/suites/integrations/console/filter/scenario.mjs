/* eslint-disable no-console */
import * as BugTrack from '@bugtrack/node';

console.log('hello');
console.log('foo');
console.log('foo2');
console.log('baz');

BugTrack.captureException(new Error('Test Error'));
