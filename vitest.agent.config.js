import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vitest.config.js';

// 只跑 tests/agent（agent 寫的測試），用來分別計算覆蓋率與突變分數
// 注意：mergeConfig 會把陣列串接而不是取代，所以 include 要直接覆寫
const config = mergeConfig(base, defineConfig({}));
config.test.include = ['tests/agent/**/*.test.js'];
export default config;
