# 分數跑者

分數跑者是一個可直接用瀏覽器開啟的靜態數學練習遊戲。學生在 60 秒內回答分數題，答對就讓跑者往終點前進，答錯會退後一步並顯示解題提示。

## 學習目標

- 比較兩個分數的大小。
- 將分數約成最簡分數。
- 練習同分母分數加減。
- 練習異分母分數加減與通分概念。

## 玩法

1. 開啟 `index.html`。
2. 選擇題型，或使用「綜合練習」。
3. 按「開始」後選出正確答案。
4. 在時間內把跑者推進到終點，挑戰更高分與連勝。

## 本機執行

不需要安裝套件。直接用瀏覽器開啟：

```text
games/fraction-runner/index.html
```

## 測試

核心分數邏輯位於 `src/fractionCore.mjs`，測試位於 `tests/fractionCore.test.mjs`。在專案根目錄執行：

```bash
node --test games/fraction-runner/tests/fractionCore.test.mjs
```
