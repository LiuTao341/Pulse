/* 节拍分析与自动混音计算（纯函数，不依赖页面，可在 Node 中测试）
 *
 * 分析：对单声道音频求 onset 包络（5 ms 帧），在 70–180 BPM 之间用梳状滤波找最强节拍，
 *       并找出第一拍的相位。置信度 = 最佳得分 / 其他候选的中位数。
 * 混音：外歌的下一拍与内歌的第一拍对齐，内歌以小幅变速（±8%）匹配外歌速度。
 */
(function (root) {
  const FRAME = 0.005;          // 包络帧长 5 ms
  const BPM_MIN = 70, BPM_MAX = 180;
  const MAX_RATE_DIFF = 0.08;   // 变速上限 ±8%，超出的歌不做自动混音
  const MIN_CONF = 1.6;         // 置信度低于此值视为节拍不可靠

  /** 单声道 PCM → onset 包络：对数能量的正向差分 */
  function onsetEnvelope(pcm, sr) {
    const hop = Math.max(1, Math.round(sr * FRAME));
    const n = Math.floor(pcm.length / hop);
    const energy = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0;
      const o = i * hop;
      for (let j = 0; j < hop; j++) { const x = pcm[o + j]; s += x * x; }
      energy[i] = Math.log(1 + (100 * s) / hop);
    }
    const onset = new Float32Array(n);
    for (let i = 1; i < n; i++) onset[i] = Math.max(0, energy[i] - energy[i - 1]);
    return onset;
  }

  /** 给定周期（帧，可小数）和相位（帧），计算梳状得分（平均强度，容忍 ±1 帧） */
  function comb(onset, period, phase) {
    let sum = 0, cnt = 0;
    for (let t = phase; t < onset.length; t += period) {
      const i = Math.round(t);
      let m = onset[i];
      if (i > 0 && onset[i - 1] > m) m = onset[i - 1];
      if (i + 1 < onset.length && onset[i + 1] > m) m = onset[i + 1];
      sum += m; cnt++;
    }
    return cnt ? sum / cnt : 0;
  }

  /** 对某个 BPM 找最佳相位，返回 {score, phaseFrames} */
  function bestPhase(onset, bpm) {
    const P = 60 / bpm / FRAME;
    let best = { score: -1, phase: 0 };
    for (let ph = 0; ph < P; ph += 1) {
      const s = comb(onset, P, ph);
      if (s > best.score) best = { score: s, phase: ph };
    }
    return best;
  }

  /** 完整分析：返回 {bpm, phase(秒), conf} */
  function analyzePcm(pcm, sr) {
    const onset = onsetEnvelope(pcm, sr);
    if (onset.length < 200) return { bpm: 0, phase: 0, conf: 0 };
    // 粗搜：0.25 BPM 步长
    const coarse = [];
    for (let bpm = BPM_MIN; bpm <= BPM_MAX; bpm += 0.25) {
      coarse.push({ bpm, ...bestPhase(onset, bpm) });
    }
    coarse.sort((a, b) => b.score - a.score);
    const top = coarse[0];
    const sortedScores = coarse.map((c) => c.score).sort((a, b) => a - b);
    const median = sortedScores[Math.floor(sortedScores.length / 2)] || 1e-9;
    // 细搜：围绕粗搜结果 ±0.3 BPM，步长 0.05
    let fine = top;
    for (let bpm = top.bpm - 0.3; bpm <= top.bpm + 0.3 + 1e-9; bpm += 0.05) {
      const c = { bpm, ...bestPhase(onset, bpm) };
      if (c.score > fine.score) fine = c;
    }
    const conf = top.score / median;
    return {
      bpm: Math.round(fine.bpm * 100) / 100,
      phase: Math.round(fine.phase * FRAME * 1000) / 1000,
      conf: Math.round(conf * 100) / 100,
    };
  }

  /**
   * 自动混音方案。out / inc：{bpm, phase, conf}（内歌以原速计）
   * nowTrack：外歌当前播放位置（歌曲时间，秒）；outRate：外歌当前速率；outDur：外歌总时长（歌曲时间）
   * fadeReal：淡变时长（真实秒）
   * 返回 {at, inStart, inRate, fadeSec} 或 null（不适合自动混音，退回普通淡入淡出）
   *   at：外歌在哪个歌曲时间点开始淡出；inStart：内歌从哪个歌曲时间开始；inRate：内歌播放速率
   */
  function automixPlan(out, inc, nowTrack, outRate, outDur, fadeReal) {
    if (!out || !inc || !(out.bpm > 0) || !(inc.bpm > 0)) return null;
    if (out.conf < MIN_CONF || inc.conf < MIN_CONF) return null;
    const effOut = out.bpm * outRate;           // 外歌此刻的实际每分钟拍数
    let rate = null;
    for (const k of [0, -1, 1]) {               // 优先不做半拍/倍拍对齐
      const r = (effOut * Math.pow(2, k)) / inc.bpm;
      if (Math.abs(r - 1) <= MAX_RATE_DIFF) { rate = r; break; }
    }
    if (rate === null) return null;
    const beat = 60 / out.bpm;                  // 外歌的拍长（歌曲时间）
    const fadeTrack = fadeReal * outRate;
    const target = Math.max(nowTrack + 0.05, outDur - fadeTrack);
    const at = out.phase + Math.ceil((target - out.phase) / beat - 1e-6) * beat;
    if (at > outDur - 0.2) return null;
    return { at, inStart: inc.phase, inRate: rate, fadeSec: fadeReal };
  }

  const api = { FRAME, MIN_CONF, MAX_RATE_DIFF, onsetEnvelope, analyzePcm, automixPlan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Beats = api;
})(typeof self !== 'undefined' ? self : globalThis);
