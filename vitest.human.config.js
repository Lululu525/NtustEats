import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vitest.config.js';

// 只跑 tests/human（組員親手寫的測試），用來分別計算覆蓋率與突變分數
export default mergeConfig(base, defineConfig({ test: { include: ['tests/human/**/*.test.js'] } }));
