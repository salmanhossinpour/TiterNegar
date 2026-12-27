import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDahlRequestBody,
  DEFAULT_DAHL_MODELS,
  extractMessageText,
  getDahlModelLabel,
  isDahlModelAvailable,
  isTimeoutError,
  pickFallbackModel,
  stripThinkingAndExtractJson,
} from './dahlClient.ts';

test('isTimeoutError detects TimeoutError, AbortError, and timeout messages', () => {
  assert.equal(isTimeoutError(Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' })), true);
  assert.equal(isTimeoutError(Object.assign(new Error('aborted'), { name: 'AbortError' })), true);
  assert.equal(isTimeoutError(new Error('Request timed out after 35s')), true);
  assert.equal(isTimeoutError({ cause: { name: 'TimeoutError' } }), true);
  assert.equal(isTimeoutError(new Error('Invalid API key')), false);
  assert.equal(isTimeoutError(null), false);
});

test('pickFallbackModel skips attempted, soon, and retired models', () => {
  const candidates = [
    'MiniMaxAI/MiniMax-M2.7',
    'Qwen/Qwen3.8-Flash-Next',
    'moonshotai/Kimi-K2.6',
    'zai-org/GLM-5.2-FP8',
    'zai-org/GLM-5.3-Flash',
  ];
  assert.equal(pickFallbackModel(candidates, ['MiniMaxAI/MiniMax-M2.7']), 'zai-org/GLM-5.3-Flash');
  assert.equal(
    pickFallbackModel(candidates, ['MiniMaxAI/MiniMax-M2.7', 'zai-org/GLM-5.3-Flash']),
    null,
  );
});

test('model catalog marks active, soon, and retired models accurately', () => {
  assert.equal(DEFAULT_DAHL_MODELS[0], 'zai-org/GLM-5.3-Flash');
  assert.equal(isDahlModelAvailable('zai-org/GLM-5.3-Flash'), true);
  assert.equal(isDahlModelAvailable('deepseek-ai/DeepSeek-V4-Flash-0731'), true);
  assert.equal(isDahlModelAvailable('MiniMaxAI/MiniMax-M2.7'), true);
  assert.equal(isDahlModelAvailable('Qwen/Qwen3.8-Flash-Next'), false);
  assert.equal(isDahlModelAvailable('moonshotai/Kimi-K2.6'), false);
  assert.equal(isDahlModelAvailable('zai-org/GLM-5.2-FP8'), false);
  assert.match(getDahlModelLabel('zai-org/GLM-5.3-Flash'), /GLM-5\.3-Flash/);
  assert.match(getDahlModelLabel('zai-org/GLM-5.3-Flash'), /پیشنهادی/);
});

test('buildDahlRequestBody caps max_tokens, disables stream, and omits rigid response_format', () => {
  const storyBody = buildDahlRequestBody({
    model: 'zai-org/GLM-5.3-Flash',
    systemPrompt: 'sys',
    userPrompt: 'usr',
    format: 'story',
  });
  assert.equal(storyBody.max_tokens, 1200);
  assert.equal(storyBody.stream, false);
  assert.equal('response_format' in storyBody, false);

  const carouselBody = buildDahlRequestBody({
    model: 'deepseek-ai/DeepSeek-V4-Flash-0731',
    systemPrompt: 'sys',
    userPrompt: 'usr',
    format: 'carousel',
  });
  assert.equal(carouselBody.max_tokens, 2200);
});

test('extractMessageText and stripThinkingAndExtractJson handle reasoning tags and arrays', () => {
  const text = extractMessageText([{ text: '<think>reasoning</think>' }, { text: '```json\n{"headline":"تیتر"}\n```' }]);
  const parsed = stripThinkingAndExtractJson(text);
  assert.equal(parsed.headline, 'تیتر');
});
