import { test } from 'node:test';
import { livesOf } from './lives.js';

test('random lives in the open world never break the engine (the other half of them: tests/engine.test.js)', () => livesOf(9, 16));
