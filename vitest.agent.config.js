import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vitest.config.js';

// 只跑 tests/agent（agent 寫的測試），用來分別計算覆蓋率與突變分數
export default mergeConfig(base, defineConfig({ test: { include: ['tests/agent/**/*.test.js'] } }));
